-- Conquista de território e as CTEs de conversão do coaching param de ignorar
-- a venda gravada como `closed`.
--
-- CAUSA
-- `sales.deal_status` é coluna GENERATED que normaliza o status cru
-- (supabase/schema.sql:4349): completed | won | closed -> 'completed'.
-- A medição de produção registrada na migration anterior
-- 20261201021500_fix_metricas_usam_deal_status.sql (comentário, linhas 10-14)
-- diz que as 550 vendas ganhas estão gravadas como `won` (464) e `closed`
-- (86), e que existem ZERO linhas com `status = 'completed'`. Logo:
--   - filtro que aceita só 'completed'        -> casa com NADA (0 de 550);
--   - filtro que aceita 'won' OR 'completed'  -> perde as 86 'closed'.
--
-- Aquela migration converteu as FUNÇÕES de métrica para `deal_status`, mas
-- deixou atrás dois objetos que não eram funções e por isso não entraram na
-- varredura — é só por isso que o trigger e a view passaram:
--
--   (a) trigger public.tr_territory_conquest em public.sales
--       (supabase/schema.sql:25207) tinha
--       WHEN ((new.status = 'won') OR (new.status = 'completed'))
--       -> as 86 vendas `closed` nunca disparavam conquista de território.
--       O irmão tr_notify_sale_victory (schema.sql:25193) já usa
--       `new.deal_status = 'completed'::deal_status`; agora os dois batem.
--
--   (b) view public.coaching_impact_metrics (supabase/schema.sql:23334-23342),
--       CTEs sales_pre e sales_post, contava
--       `count(*) FILTER (WHERE sa.status = 'completed')` e
--       `avg(sa.amount) FILTER (WHERE sa.status = 'completed')`
--       -> pre_conversion, post_conversion, pre_ticket e post_ticket eram 0
--       para TODAS as sessões de coaching, porque nenhuma venda tem
--       status = 'completed'. O painel de impacto do coaching mostrava
--       conversão e ticket zerados antes e depois de toda sessão.
--
-- POR QUE A FUNÇÃO DO TRIGGER TAMBÉM ENTRA AQUI
-- Corrigir só o WHEN tornaria o trigger perigoso em vez de certo:
--   1. private.handle_territory_conquest (supabase/schema.sql:9258) escolhe o
--      dono do território com o mesmo filtro incompleto
--      `(status = 'won' OR status = 'completed')`, então a receita das 86
--      vendas `closed` continuaria invisível para a liderança do território;
--   2. o INSERT em territory_history (supabase/schema.sql:9272) grava as
--      colunas `event_type` e `description`, que NÃO EXISTEM na tabela
--      (DDL em supabase/schema.sql:5149 e tipo gerado do banco em
--      src/integrations/supabase/types.ts:20144, ambos sem essas colunas):
--      ao ser alcançado, esse INSERT levanta 42703 (undefined_column) e, por
--      ser trigger AFTER INSERT, aborta a venda inteira. Hoje isso só não
--      acontece porque territory_history nunca recebeu linha nenhuma.
--      Alargar o WHEN sem corrigir o INSERT ampliaria a superfície desse
--      aborto para as vendas `closed`. Reproduzido em Postgres 16 local com
--      as definições atuais do schema: inserir uma venda `won` com
--      territory_id aborta com
--      `ERROR: 42703: column "event_type" of relation "territory_history"
--      does not exist`. As colunas usadas abaixo são as mesmas
--      que private.update_territory_conquests grava
--      (20261005210000_territory_history_fk_and_conquest_fix.sql:82). Essa
--      irmã foi corrigida em 2026-10-05 quanto à FK e às colunas do histórico,
--      mas NÃO quanto ao status: ela segue com `status IN ('won','completed')`
--      em três lugares (20261005210000:39,43,52) e por isso as vendas `closed`
--      continuam invisíveis no recompute periódico que popula
--      public.territories por NOME. Fora do escopo desta migration (uma
--      tarefa, uma branch) — vai para "Próximos passos".
--
-- Nada aqui é DDL de tabela: um trigger, uma função de trigger e uma view de
-- leitura. Assinaturas, colunas da view e grants ficam idênticos
-- (CREATE OR REPLACE preserva privilégios), então nenhuma linha de negócio
-- muda — passa a enxergar o que já estava gravado.

-- ============================================================================
-- (a) trigger tr_territory_conquest — passa a usar a coluna normalizada
-- ============================================================================
-- ALCANCE REAL DESTE CONSERTO, dito sem rodeio: o trigger continua
-- AFTER INSERT, como era. No CRM a venda nasce pending/negotiation/proposal e
-- VIRA fechada por UPDATE — caminho que este trigger nunca cobriu e continua
-- não cobrindo. Logo o `WHEN` novo só tem efeito em venda INSERIDA já fechada.
--
-- Por que NÃO estendi para AFTER INSERT OR UPDATE OF status, que seria o
-- conserto completo: a função ACUMULA (`total_revenue + NEW.amount`,
-- `total_deals + 1`). Disparar em UPDATE somaria a mesma venda de novo a cada
-- mudança de status que caísse em estado ganho — receita de território
-- contada em dobro, defeito pior que o atual. Cobrir o UPDATE exige trocar o
-- acumulador por recomputo (SUM sobre o território), o que muda o significado
-- de territories.total_revenue e colide com o recompute periódico da irmã:
-- é mudança de arquitetura, não deste conserto.
--
-- E as vendas `closed` JÁ GRAVADAS não conquistam retroativamente: isso exige
-- backfill, que é escrita de dado em produção e decisão do dono (AGENTS §5.8).
-- O trigger passa a cobrir UPDATE das três colunas que decidem o resultado do
-- handler (status -> deal_status, amount -> SUM, salesperson_id -> dono). Sem
-- isso, editar o valor de uma venda fechada deixava o território com o número
-- velho: a venda mudava, o total não. Resgatado da #908
-- (20261202220000_conquista_recomputa_e_cobre_update.sql), do outro agente.
-- `deal_status` fica de fora da lista por ser coluna GENERATED — muda sempre
-- junto com `status`.
DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
CREATE TRIGGER tr_territory_conquest
  AFTER INSERT OR UPDATE OF status, amount, salesperson_id ON public.sales
  FOR EACH ROW
  WHEN (NEW.deal_status = 'completed'::public.deal_status)
  EXECUTE FUNCTION private.handle_territory_conquest();

-- ============================================================================
-- (a.2) private.handle_territory_conquest — líder do território por
--       deal_status e INSERT nas colunas que territory_history realmente tem
-- ============================================================================
CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_territory_id UUID;
    v_top_salesperson_id UUID;
    v_top_revenue NUMERIC;
    v_top_deals INTEGER;
    v_current_owner_id UUID;
    v_total_revenue NUMERIC;
    v_total_deals INTEGER;
BEGIN
    -- Venda sem território não conquista nada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    v_territory_id := NEW.territory_id;

    -- Totais do território RECOMPUTADOS do zero, não somados. A versão anterior
    -- fazia `total_revenue + NEW.amount`, o que só está certo no INSERT e só se
    -- nenhum outro caminho já tiver contado a venda: com o trigger cobrindo
    -- UPDATE (acima) e com tr_sync_territory delegando para
    -- private.sincronizar_territorio (migration irmã), somar duplicaria a
    -- receita. Resgatado da #908 (20261202220000_conquista_recomputa_e_cobre_update.sql).
    SELECT COALESCE(SUM(amount), 0), COUNT(*)::INTEGER
      INTO v_total_revenue, v_total_deals
      FROM public.sales
     WHERE territory_id = v_territory_id
       AND deal_status = 'completed'::public.deal_status;

    UPDATE public.territories
    SET total_revenue = v_total_revenue,
        total_deals = v_total_deals,
        updated_at = now()
    WHERE id = v_territory_id
    RETURNING current_owner_id INTO v_current_owner_id;

    -- Vendedor com a maior receita ganha no território. `deal_status` cobre
    -- completed/won/closed; `status` cru deixava as vendas `closed` de fora.
    -- `salesperson_id IS NOT NULL` é obrigatório: sem ele o grupo NULL (vendas
    -- sem vendedor) ganha o ORDER BY quando é a maior receita, e o território
    -- fica sem dono. A #908 mediu a divergência contra a função irmã, com a
    -- mesma população: 9000,00/2/(sem dono) por ID contra 9000,00/2/Bruno por NOME.
    SELECT salesperson_id, revenue, deals
      INTO v_top_salesperson_id, v_top_revenue, v_top_deals
    FROM (
        SELECT salesperson_id,
               SUM(amount) AS revenue,
               COUNT(*)::INTEGER AS deals
        FROM public.sales
        WHERE territory_id = v_territory_id
          AND deal_status = 'completed'::public.deal_status
          AND salesperson_id IS NOT NULL
        GROUP BY salesperson_id
        ORDER BY revenue DESC
        LIMIT 1
    ) sub;

    -- Só registra quando o dono muda de fato
    IF v_top_salesperson_id IS NOT NULL AND (v_current_owner_id IS NULL OR v_top_salesperson_id <> v_current_owner_id) THEN
        UPDATE public.territories
        SET current_owner_id = v_top_salesperson_id,
            conquered_at = now()
        WHERE id = v_territory_id;

        INSERT INTO public.territory_history (territory_id, salesperson_id, revenue_contribution, deals_count, conquered_at)
        VALUES (v_territory_id, v_top_salesperson_id, COALESCE(v_top_revenue, 0), COALESCE(v_top_deals, 0), now());
    END IF;

    RETURN NEW;
END;
$function$;

-- ============================================================================
-- (b) view coaching_impact_metrics — CTEs sales_pre/sales_post por deal_status
--     Definição idêntica à vigente (supabase/schema.sql:23308-23375); muda
--     apenas o predicado dos quatro FILTER.
-- ============================================================================
CREATE OR REPLACE VIEW public.coaching_impact_metrics
    WITH (security_invoker = true)
AS
WITH base AS (
         SELECT cs.id AS session_id,
            cs.salesperson_id,
            cs.coach_id,
            cs.completed_at,
            cs.focus_skills,
            cs.outcome_rating
           FROM coaching_sessions cs
          WHERE cs.status = 'completed'::text AND cs.completed_at IS NOT NULL AND cs.salesperson_id IS NOT NULL
        ), score_pre AS (
         SELECT b_1.session_id,
            avg(s.overall_score) AS pre_avg_overall
           FROM base b_1
             LEFT JOIN call_coaching_scorecards s ON s.salesperson_id = b_1.salesperson_id AND s.calculated_at >= (b_1.completed_at - '30 days'::interval) AND s.calculated_at < b_1.completed_at
          GROUP BY b_1.session_id
        ), score_post AS (
         SELECT b_1.session_id,
            avg(s.overall_score) AS post_avg_overall
           FROM base b_1
             LEFT JOIN call_coaching_scorecards s ON s.salesperson_id = b_1.salesperson_id AND s.calculated_at > b_1.completed_at AND s.calculated_at <= (b_1.completed_at + '30 days'::interval)
          GROUP BY b_1.session_id
        ), sales_pre AS (
         SELECT b_1.session_id,
            count(*) FILTER (WHERE sa.deal_status = 'completed'::public.deal_status)::numeric / NULLIF(count(*), 0)::numeric AS pre_conversion,
            avg(sa.amount) FILTER (WHERE sa.deal_status = 'completed'::public.deal_status) AS pre_ticket
           FROM base b_1
             LEFT JOIN sales sa ON sa.salesperson_id = b_1.salesperson_id AND sa.created_at >= (b_1.completed_at - '30 days'::interval) AND sa.created_at < b_1.completed_at
          GROUP BY b_1.session_id
        ), sales_post AS (
         SELECT b_1.session_id,
            count(*) FILTER (WHERE sa.deal_status = 'completed'::public.deal_status)::numeric / NULLIF(count(*), 0)::numeric AS post_conversion,
            avg(sa.amount) FILTER (WHERE sa.deal_status = 'completed'::public.deal_status) AS post_ticket
           FROM base b_1
             LEFT JOIN sales sa ON sa.salesperson_id = b_1.salesperson_id AND sa.created_at > b_1.completed_at AND sa.created_at <= (b_1.completed_at + '30 days'::interval)
          GROUP BY b_1.session_id
        )
 SELECT b.session_id,
    b.salesperson_id,
    b.coach_id,
    b.completed_at,
    b.focus_skills,
    b.outcome_rating,
    COALESCE(sp.pre_avg_overall, 0::numeric) AS pre_avg_overall,
    COALESCE(spo.post_avg_overall, 0::numeric) AS post_avg_overall,
        CASE
            WHEN COALESCE(sp.pre_avg_overall, 0::numeric) = 0::numeric THEN 0::numeric
            ELSE (COALESCE(spo.post_avg_overall, 0::numeric) - sp.pre_avg_overall) / sp.pre_avg_overall * 100::numeric
        END AS delta_overall,
    COALESCE(sap.pre_conversion, 0::numeric) AS pre_conversion,
    COALESCE(sapo.post_conversion, 0::numeric) AS post_conversion,
        CASE
            WHEN COALESCE(sap.pre_conversion, 0::numeric) = 0::numeric THEN 0::numeric
            ELSE (COALESCE(sapo.post_conversion, 0::numeric) - sap.pre_conversion) / sap.pre_conversion * 100::numeric
        END AS delta_conversion,
    COALESCE(sap.pre_ticket, 0::numeric) AS pre_ticket,
    COALESCE(sapo.post_ticket, 0::numeric) AS post_ticket,
        CASE
            WHEN COALESCE(sap.pre_ticket, 0::numeric) = 0::numeric THEN 0::numeric
            ELSE (COALESCE(sapo.post_ticket, 0::numeric) - sap.pre_ticket) / sap.pre_ticket * 100::numeric
        END AS delta_ticket
   FROM base b
     LEFT JOIN score_pre sp ON sp.session_id = b.session_id
     LEFT JOIN score_post spo ON spo.session_id = b.session_id
     LEFT JOIN sales_pre sap ON sap.session_id = b.session_id
     LEFT JOIN sales_post sapo ON sapo.session_id = b.session_id;
