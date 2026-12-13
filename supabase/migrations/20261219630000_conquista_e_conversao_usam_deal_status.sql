-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança real já está em produção desde 2026-12-08: ledger
-- supabase_migrations.schema_migrations tem a linha
-- version='20261208540000' name='20261208540000_conquista_e_conversao_usam_deal_status',
-- com `statements` NULL (texto original da migration não ficou gravado).
--
-- VERSÃO REATRIBUÍDA: o nome original no ledger é '20261208540000'. Como o
-- gate de CI (scripts/check-migrations.mjs, regra 4) exige que todo arquivo
-- NOVO tenha versão estritamente MAIOR que a maior já presente no repo
-- (origin/main, no momento desta reconciliação: 20261219620000), este arquivo
-- usa a versão nova '20261219630000' só para passar no gate. O ledger de
-- produção mantém a versão original '20261208540000' — este arquivo é apenas
-- para paridade de ambiente novo/local.
--
-- O QUE A INTROSPECÇÃO DO CATÁLOGO (2026-12-13) CONFIRMOU PARA OS DOIS OBJETOS
-- cujo nome bate com "conquista" (território) e "conversão" (coaching):
--
--   (a) trigger public.tr_territory_conquest + função
--       private.handle_territory_conquest em public.sales: o WHEN do trigger
--       já usa `NEW.deal_status = 'completed'::deal_status` (coluna GENERATED
--       que normaliza completed/won/closed), consistente com o trigger irmão
--       tr_notify_sale_victory.
--
--   (b) view public.coaching_impact_metrics: as CTEs sales_pre/sales_post
--       já filtram por `sa.deal_status = 'completed'::deal_status` nos 4
--       FILTER (pre_conversion, pre_ticket, post_conversion, post_ticket).
--
-- NOTA SOBRE private.handle_territory_conquest: existe também no repo o
-- arquivo supabase/migrations/20261209050000_conquista_e_conversao_usam_deal_status.sql
-- (nome idêntico, versão diferente — o ledger tem as DUAS versões para o
-- mesmo nome, 20261208540000 e 20261209050000; a leitura mais provável é que
-- a mesma migration rodou à mão em 08/12 antes do pipeline por arquivo existir
-- e foi recommitada como arquivo em 09/12). Aquele arquivo grava para
-- handle_territory_conquest uma implementação INLINE (recomputa dono do
-- território e insere em territory_history). A versão REALMENTE ativa em
-- produção hoje é mais simples — delega para private.sincronizar_territorio,
-- introduzida por 20261208541000_territorio_fonte_unica.sql (version
-- 20261208541000 < 20261209050000, mas aplicada por último na prática: o
-- auto-apply roda por ordem de push/arquivo, não necessariamente por ordem
-- numérica de versão entre PRs distintos). Isto é uma inconsistência
-- pré-existente nos arquivos já commitados (fora do escopo desta
-- reconciliação, uma tarefa/uma branch) — ver "Próximos passos". Para esta
-- migration eu reproduzo o estado REAL confirmado por introspecção
-- (pg_get_functiondef), não o conteúdo do arquivo 20261209050000: como esta
-- versão (20261219630000) é a maior de todo o diretório, rodar as migrations
-- em ordem numérica numa base nova termina exatamente neste estado — igual à
-- produção hoje.

-- ============================================================================
-- (a) trigger tr_territory_conquest — dispara quando a venda nasce com
--     deal_status = 'completed' (confirmado via pg_get_triggerdef)
-- ============================================================================
DROP TRIGGER IF EXISTS tr_territory_conquest ON public.sales;
CREATE TRIGGER tr_territory_conquest
  AFTER INSERT ON public.sales
  FOR EACH ROW
  WHEN (NEW.deal_status = 'completed'::public.deal_status)
  EXECUTE FUNCTION private.handle_territory_conquest();

-- ============================================================================
-- (a.2) private.handle_territory_conquest — estado vigente (confirmado via
--       pg_get_functiondef em 2026-12-13): delega para sincronizar_territorio,
--       função única de recompute introduzida por
--       20261208541000_territorio_fonte_unica.sql.
-- ============================================================================
CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Venda sem território não conquista nada; o núcleo também retorna cedo
    -- com NULL, mas sair aqui evita a chamada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Núcleo único: recomputa totais, decide o dono e grava territory_history.
    PERFORM private.sincronizar_territorio(NEW.territory_id);

    RETURN NEW;
END;
$function$;

-- ============================================================================
-- (b) view coaching_impact_metrics — CTEs sales_pre/sales_post por deal_status
--     (definição idêntica à vigente, confirmada via pg_get_viewdef)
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
