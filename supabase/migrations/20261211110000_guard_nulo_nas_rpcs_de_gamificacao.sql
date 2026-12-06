-- Quatro RPCs de gamificacao deixavam passar quem NAO e vendedor.
--
-- CAUSA (lida em 06/12/2026 em
-- supabase/migrations/20260412115439_2c138808-113d-4264-aa0d-82a9a94875fa.sql)
-- As quatro funcoes guardam o acesso assim:
--
--   v_caller_sp_id := get_current_salesperson_id();
--   IF v_caller_sp_id != p_salesperson_id AND NOT is_admin_or_manager(auth.uid())
--   THEN RAISE EXCEPTION 'Not authorized'; END IF;
--
--   * increment_sales_streak(uuid)          — :53-56
--   * increment_combo(uuid)                 — :88-91
--   * increment_goal_progress(uuid,integer) — :118-121 (compara com v_goal_sp_id)
--   * add_league_weekly_xp(uuid,integer)    — :150-153
--
-- get_current_salesperson_id() devolve NULL para qualquer usuario autenticado
-- que nao esteja em salespeople. Em SQL, `NULL != <uuid>` nao e falso: e NULL.
-- Com `NULL AND true` o IF tambem resulta NULL, o ramo nao e tomado, a
-- EXCEPTION nunca dispara e o UPDATE roda — ou seja, a guarda so funciona para
-- quem JA e vendedor. Em increment_goal_progress o mesmo vale quando a meta nao
-- existe e v_goal_sp_id sai NULL.
--
-- EFEITO
-- As quatro tem EXECUTE para `authenticated`:
--   * 20260831130000_harden_public_access_and_privileged_rpcs.sql:675-680
--     (add_league_weekly_xp, increment_combo, increment_goal_progress)
--   * 20260514211202_a6925846-148b-41a2-a354-f5391d6c5051.sql:31,40
--     (increment_sales_streak, via harden_function)
-- Logo qualquer conta logada que nao seja vendedor podia somar sequencia, combo,
-- progresso de meta e XP semanal de liga de QUALQUER vendedor — inflando
-- ranking, premio e meta sem passar por admin nem gestor.
--
-- CORRECAO
-- A guarda passa a recusar explicitamente o chamador sem vendedor:
--   IF NOT is_admin_or_manager(auth.uid())
--      AND (v_caller_sp_id IS NULL OR v_caller_sp_id <> p_salesperson_id)
-- Admin e gestor seguem podendo agir por qualquer vendedor; o vendedor segue
-- podendo agir sobre si. Quem nao e nenhum dos dois passa a receber
-- 'Not authorized'. Nenhuma outra linha do corpo muda, e CREATE OR REPLACE
-- preserva os grants e o `SET search_path TO 'public'` que cada funcao declara.
--
-- Verificacao depois de aplicar (nao foi possivel rodar nesta sessao: o canal
-- de SQL respondeu 401 Invalid access token):
--   select p.proname, now() as server_time
--     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.proname in ('increment_sales_streak','increment_combo',
--                        'increment_goal_progress','add_league_weekly_xp')
--      and p.prosrc like '%IS NULL OR v_caller_sp_id%';
--   -- esperado: 4 linhas (a de goal_progress casa pelo bloco equivalente)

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
