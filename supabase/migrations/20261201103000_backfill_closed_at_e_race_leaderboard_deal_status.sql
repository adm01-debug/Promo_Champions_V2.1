-- Rankings voltam a refletir as vendas ganhas.
--
-- Três defeitos confirmados no banco de produção (usyxfpqlsspldubptrdl),
-- todos da mesma família já tratada pela campanha [STATUS-CANON]
-- (20261001220100) e pela auditoria top 25 #8 (20261013152000), que não
-- chegaram nestes pontos.
--
-- ===========================================================================
-- 1) race_leaderboard_view perde as vendas 'closed'
-- ===========================================================================
-- Os três agregados da view filtram `s.status = ANY (ARRAY['won','completed'])`
-- e deixam 'closed' de fora. Medido em produção:
--
--   select count(*), sum(amount) from sales where status = 'closed'
--   -> 86 vendas, R$ 442.388,11
--
-- Ou seja: o placar da corrida ignora R$ 442 mil de venda ganha. Passa a usar
-- `s.deal_status = 'completed'`, a coluna GENERATED que normaliza
-- completed/won/closed — mesma fonte única que mv_competitive_ranking já usa
-- desde 20261013152000.
--
-- ===========================================================================
-- 2) closed_at é NULL em 100% das vendas — o backfill nunca rodou
-- ===========================================================================
--   select count(*), count(closed_at) from sales
--   -> 957 linhas, 0 com closed_at (inclusive nas 550 ganhas)
--
-- O backfill que deveria tê-lo preenchido existe em
-- 20260814072502_winloss_extend_sales.sql:24-27, mas essa migration foi
-- MARCADA como aplicada sem nunca executar: ela está na linha 606 de
-- 20261117090000_marca_594_migrations_como_aplicadas.sql, que é INSERT-only no
-- ledger ("INSERT apenas: nao cria, altera nem remove objeto nenhum"). Nesse
-- repo, versão presente em schema_migrations NÃO prova execução.
--
-- Por que importa: mv_competitive_ranking janela o mês por
-- COALESCE(closed_at, updated_at). Com closed_at NULL, a janela cai em
-- updated_at, que QUALQUER edição move — então editar o valor de uma venda
-- ganha de 2025 joga o valor inteiro dela no ranking do mês corrente.
--
-- ESCOLHA DE DATA (diverge do backfill original — reversível):
-- o original usava `closed_at = updated_at`. Em produção, as 550 vendas ganhas
-- têm updated_at TODAS em 2026-10 (artefato de um toque em massa), enquanto
-- created_at se distribui de 2025-03 a 2026-10 como datas reais de venda.
-- Usar updated_at atribuiria R$ 3,7 mi de receita a um único mês. Por isso o
-- backfill usa created_at, que preserva a distribuição real.
-- Para reverter esta escolha:
--   UPDATE public.sales SET closed_at = updated_at
--    WHERE deal_status = 'completed';
--
-- ===========================================================================
-- 3) trg_sales_stamp_closed_at não cobre linha ganha já existente
-- ===========================================================================
-- O estampador só age em INSERT ou quando o status MUDA
-- (`TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status`). Já
-- set_updated_at e update_sales_updated_at (ambos BEFORE UPDATE) sobem
-- updated_at em qualquer edição. Resultado: uma venda ganha que entre com
-- closed_at NULL fica NULL para sempre, e cada edição a reposiciona no mês
-- corrente do ranking.
--
-- Passa a estampar também a linha já ganha cujo closed_at esteja NULL, usando
-- OLD.updated_at (quando houver) em vez de now() — assim a correção não
-- afirma que uma venda antiga fechou hoje.

-- ---------------------------------------------------------------------------
-- 1) race_leaderboard_view
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.race_leaderboard_view AS
 WITH season_metrics AS (
         SELECT rs.id AS season_id,
            rs.role_type,
            rs.start_date,
            rs.end_date,
            rs.goal_amount,
            rc.id AS car_id,
            rc.salesperson_id,
            sp.name AS salesperson_name,
            sp.avatar_url,
            rc.car_number,
            rc.primary_color,
            rc.secondary_color,
            rc.car_style,
            rc.nickname,
            COALESCE(sum(s.amount) FILTER (WHERE (s.deal_status = 'completed'::deal_status)), (0)::numeric) AS sales_value_raw,
            (count(s.id) FILTER (WHERE (s.deal_status = 'completed'::deal_status)))::numeric AS deals_count_raw,
            (count(DISTINCT s.client_name) FILTER (WHERE (s.deal_status = 'completed'::deal_status)))::numeric AS new_clients_raw,
            ( SELECT (count(*))::numeric AS count
                   FROM activities a
                  WHERE ((a.salesperson_id = rc.salesperson_id) AND ((a.created_at)::date >= rs.start_date) AND ((a.created_at)::date <= rs.end_date) AND (a.deleted_at IS NULL))) AS activities_raw,
            ( SELECT (count(*))::numeric AS count
                   FROM activities a
                  WHERE ((a.salesperson_id = rc.salesperson_id) AND ((a.created_at)::date >= rs.start_date) AND ((a.created_at)::date <= rs.end_date) AND (a.deleted_at IS NULL) AND (a.outcome = ANY (ARRAY['connected'::activity_outcome, 'qualified'::activity_outcome, 'scheduled'::activity_outcome, 'callback'::activity_outcome])))) AS conversations_raw
           FROM (((race_seasons rs
             CROSS JOIN race_cars rc)
             JOIN salespeople sp ON ((sp.id = rc.salesperson_id)))
             LEFT JOIN sales s ON (((s.salesperson_id = rc.salesperson_id) AND ((s.created_at)::date >= rs.start_date) AND ((s.created_at)::date <= rs.end_date))))
          WHERE ((rs.status = 'active'::text) AND (((sp.role)::text = rs.role_type) OR ((sp.role)::text = 'hybrid'::text)))
          GROUP BY rs.id, rs.role_type, rs.start_date, rs.end_date, rs.goal_amount, rc.id, rc.salesperson_id, sp.name, sp.avatar_url, rc.car_number, rc.primary_color, rc.secondary_color, rc.car_style, rc.nickname
        ), scored AS (
         SELECT sm.season_id,
            sm.role_type,
            sm.start_date,
            sm.end_date,
            sm.goal_amount,
            sm.car_id,
            sm.salesperson_id,
            sm.salesperson_name,
            sm.avatar_url,
            sm.car_number,
            sm.primary_color,
            sm.secondary_color,
            sm.car_style,
            sm.nickname,
            sm.sales_value_raw,
            sm.deals_count_raw,
            sm.new_clients_raw,
            sm.activities_raw,
            sm.conversations_raw,
            COALESCE(( SELECT sum(((
                        CASE rsr.metric_code
                            WHEN 'sales_value'::text THEN sm.sales_value_raw
                            WHEN 'sales_value_originated'::text THEN sm.sales_value_raw
                            WHEN 'new_clients_activated'::text THEN sm.new_clients_raw
                            WHEN 'stakeholders_captured'::text THEN sm.new_clients_raw
                            WHEN 'routine_compliance'::text THEN sm.activities_raw
                            WHEN 'conversations_initiated'::text THEN sm.conversations_raw
                            WHEN 'markup_pct'::text THEN (sm.sales_value_raw * 0.3)
                            ELSE (0)::numeric
                        END * rsr.points_per_unit) * rsr.weight)) AS sum
                   FROM race_scoring_rules rsr
                  WHERE (rsr.season_id = sm.season_id)), sm.sales_value_raw) AS score_raw
           FROM season_metrics sm
        )
 SELECT season_id,
    car_id,
    salesperson_id,
    salesperson_name,
    avatar_url,
    car_number,
    primary_color,
    secondary_color,
    car_style,
    nickname,
    role_type,
    sales_value_raw AS total_sales,
    (deals_count_raw)::bigint AS deals_count,
    new_clients_raw AS new_clients_count,
    activities_raw AS activities_count,
    conversations_raw AS conversations_count,
    score_raw AS score,
        CASE
            WHEN (goal_amount > (0)::numeric) THEN LEAST(1.0, (score_raw / goal_amount))
            ELSE (0)::numeric
        END AS progress
   FROM scored;

COMMENT ON VIEW public.race_leaderboard_view IS
'Placar da corrida por temporada ativa. Venda ganha = deal_status ''completed'' '
'(cobre completed/won/closed). Antes filtrava status IN (''won'',''completed''), '
'o que descartava 86 vendas ''closed'' / R$ 442.388,11.';

-- ---------------------------------------------------------------------------
-- 2) Backfill de closed_at (o que 20260814072502:24-27 nunca executou)
-- ---------------------------------------------------------------------------
-- Em bloco DO (um único statement, portanto atômico) com os dois gatilhos de
-- updated_at suspensos. Motivo: set_updated_at e update_sales_updated_at são
-- BEFORE UPDATE e sobem updated_at em qualquer edição. Sem suspendê-los, o
-- backfill marcaria as 825 linhas como "atualizadas agora" e
-- useWinByHourMatrix (src/hooks/win-loss/useWinByHourMatrix.ts, que usa
-- updated_at como hora de fechamento) passaria a mostrar todas as vendas numa
-- única célula do dia de hoje. Sendo um único statement, qualquer falha
-- reverte os ALTER TABLE junto — os gatilhos não ficam desligados.
DO $backfill$
DECLARE
  v_afetadas integer;
BEGIN
  ALTER TABLE public.sales DISABLE TRIGGER set_updated_at;
  ALTER TABLE public.sales DISABLE TRIGGER update_sales_updated_at;

  UPDATE public.sales
     SET closed_at = created_at
   WHERE closed_at IS NULL
     AND deal_status IN ('completed', 'lost');

  GET DIAGNOSTICS v_afetadas = ROW_COUNT;

  ALTER TABLE public.sales ENABLE TRIGGER set_updated_at;
  ALTER TABLE public.sales ENABLE TRIGGER update_sales_updated_at;

  RAISE NOTICE 'backfill closed_at: % linhas', v_afetadas;
END
$backfill$;

-- ---------------------------------------------------------------------------
-- 3) trg_sales_stamp_closed_at cobre a linha já ganha sem closed_at
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_sales_stamp_closed_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Reabriu (saiu de um status terminal): limpa o selo.
  IF TG_OP = 'UPDATE'
     AND OLD.status IN ('completed', 'won', 'closed', 'lost', 'cancelled')
     AND NEW.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled') THEN
    NEW.closed_at := NULL;
  END IF;

  IF NEW.status IN ('completed', 'won', 'closed') AND NEW.closed_at IS NULL THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
      -- Fechou agora: a data é agora.
      NEW.closed_at := now();
    ELSE
      -- Linha já ganha, editada por outro motivo (valor, cliente, observação):
      -- não afirmar que fechou hoje. Preserva a data que a linha já tinha
      -- antes desta edição; set_updated_at/update_sales_updated_at sobem
      -- updated_at em qualquer UPDATE, então usar now() aqui jogaria a venda
      -- para o mês corrente em mv_competitive_ranking.
      NEW.closed_at := COALESCE(OLD.closed_at, OLD.updated_at, OLD.created_at, now());
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.trg_sales_stamp_closed_at() IS
'Estampa sales.closed_at. Fechamento novo -> now(). Linha já ganha com '
'closed_at NULL editada por outro motivo -> preserva a data anterior '
'(OLD.updated_at/created_at), para a edição não reposicionar a venda no mês '
'corrente de mv_competitive_ranking.';
