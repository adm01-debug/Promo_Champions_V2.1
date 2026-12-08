-- ============================================================================
-- Resgate de tres migrations que ficaram fora da main (PRs #1011, #1012, #1016
-- fechadas sem merge). Verificado em producao em 08/12/2026: todas as funcoes
-- abaixo continuam existindo no banco oficial.
--
-- PARTE 1 ? funcoes que citam a tabela `deals`, que NAO EXISTE
--   public.deals foi extinta; to_regclass('public.deals') devolve NULL. As oito
--   funcoes abaixo citam `deals` no corpo e por isso levantam 42P01 (relation
--   does not exist) na primeira instrucao. Nenhuma tem chamador: zero
--   referencias em src/, supabase/functions/ e scripts/, e zero chamadores em
--   pg_proc. Sao codigo morto exposto no schema publico apenas para falhar.
--   Excecao: update_lead_score tem chamador (ai-agent-orchestrator) e por isso
--   e REESCRITA em vez de removida ? ver PARTE 2.
--
-- PARTE 2 ? update_lead_score volta a funcionar
--   A funcao calculava o score com LEFT JOIN deals. Passa a usar as fontes que
--   existem hoje: `sales` (a venda) e `activities`. Mantem a mesma formula
--   (10 por venda, 5 por atividade, +20 se houve contato nos ultimos 7 dias) e
--   a mesma assinatura, para nao quebrar o orquestrador de IA.
--
-- PARTE 3 ? guarda nula nas RPCs de gamificacao (resgate da #1016)
--   get_current_salesperson_id() devolve NULL para usuario autenticado que nao
--   seja vendedor, e `NULL <> p_salesperson_id` resulta NULL ? o IF nunca
--   dispara e a funcao grava em nome de qualquer vendedor. Medido em producao
--   em 08/12/2026: guarda nula presente em increment_sales_streak,
--   increment_combo e add_league_weekly_xp.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PARTE 1 ? remover as funcoes mortas que citam `deals`
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.aggregate_sales_stats(uuid, date, date);
DROP FUNCTION IF EXISTS public.archive_old_data(integer);
DROP FUNCTION IF EXISTS public.calculate_deal_health_score(uuid);
DROP FUNCTION IF EXISTS public.calculate_deal_probability(uuid);
DROP FUNCTION IF EXISTS public.calculate_team_performance(uuid, timestamp without time zone, timestamp without time zone);
DROP FUNCTION IF EXISTS public.cleanup_deleted_records();
DROP FUNCTION IF EXISTS public.generate_sales_forecast(uuid, integer);
DROP FUNCTION IF EXISTS public.update_client_score(uuid);
DROP FUNCTION IF EXISTS public.reconcile_forecast_accuracy(integer);

-- ---------------------------------------------------------------------------
-- PARTE 2 ? update_lead_score passa a usar `sales` e `activities`
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_lead_score(client_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_score INT;
  v_caller_sp uuid;
BEGIN
  v_caller_sp := get_current_salesperson_id();
  IF NOT is_admin_or_manager(auth.uid())
     AND (v_caller_sp IS NULL OR NOT EXISTS (
       SELECT 1 FROM public.clients c
       WHERE c.id = client_id
         AND (c.owner_id = v_caller_sp OR c.created_by = v_caller_sp)
     )) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT
    (COALESCE(sale_count, 0) * 10) +
    (COALESCE(activity_count, 0) * 5) +
    (CASE WHEN last_contact > NOW() - INTERVAL '7 days' THEN 20 ELSE 0 END)
  INTO v_score
  FROM (
    SELECT
      COUNT(DISTINCT s.id) AS sale_count,
      COUNT(DISTINCT a.id) AS activity_count,
      MAX(a.created_at)    AS last_contact
    FROM public.clients c
    LEFT JOIN public.sales s      ON s.client_id = c.id
    LEFT JOIN public.activities a ON a.client_id = c.id
    WHERE c.id = client_id
  ) stats;

  UPDATE public.clients SET lead_score = v_score WHERE id = client_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- PARTE 3 ? guarda de gamificacao recusa quem nao e vendedor
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_sales_streak(p_salesperson_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_caller_sp_id uuid;
BEGIN
  v_caller_sp_id := get_current_salesperson_id();
  IF NOT is_admin_or_manager(auth.uid())
     AND (v_caller_sp_id IS NULL OR v_caller_sp_id <> p_salesperson_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.sales_streaks SET
    current_streak = current_streak + 1,
    longest_streak = GREATEST(longest_streak, current_streak + 1),
    last_sale_date = CURRENT_DATE,
    updated_at = now()
  WHERE salesperson_id = p_salesperson_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_combo(p_salesperson_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_caller_sp_id uuid;
BEGIN
  v_caller_sp_id := get_current_salesperson_id();
  IF NOT is_admin_or_manager(auth.uid())
     AND (v_caller_sp_id IS NULL OR v_caller_sp_id <> p_salesperson_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.combo_tracking SET
    actions_count = actions_count + 1,
    current_tier = LEAST(current_tier + 1, 10),
    current_multiplier = LEAST(current_multiplier + 0.1, 3.0),
    max_tier_today = GREATEST(max_tier_today, LEAST(current_tier + 1, 10)),
    updated_at = now()
  WHERE salesperson_id = p_salesperson_id AND combo_date = CURRENT_DATE;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_goal_progress(
  p_goal_id uuid,
  p_increment integer DEFAULT 1
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_caller_sp_id uuid;
  v_goal_sp_id uuid;
BEGIN
  v_caller_sp_id := get_current_salesperson_id();
  SELECT salesperson_id INTO v_goal_sp_id FROM public.progressive_goals WHERE id = p_goal_id;

  IF NOT is_admin_or_manager(auth.uid())
     AND (
       v_caller_sp_id IS NULL
       OR v_goal_sp_id IS NULL
       OR v_caller_sp_id <> v_goal_sp_id
     ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_increment <= 0 OR p_increment > 100 THEN
    RAISE EXCEPTION 'Invalid increment (must be 1-100)';
  END IF;

  UPDATE public.progressive_goals SET
    current_progress = current_progress + p_increment,
    updated_at = now()
  WHERE id = p_goal_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_league_weekly_xp(
  p_salesperson_id uuid,
  p_xp integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_caller_sp_id uuid;
BEGIN
  v_caller_sp_id := get_current_salesperson_id();
  IF NOT is_admin_or_manager(auth.uid())
     AND (v_caller_sp_id IS NULL OR v_caller_sp_id <> p_salesperson_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_xp <= 0 OR p_xp > 10000 THEN
    RAISE EXCEPTION 'Invalid XP amount';
  END IF;

  UPDATE public.league_members SET
    weekly_xp = weekly_xp + p_xp,
    updated_at = now()
  WHERE salesperson_id = p_salesperson_id;

  RETURN FOUND;
END;
$$;
