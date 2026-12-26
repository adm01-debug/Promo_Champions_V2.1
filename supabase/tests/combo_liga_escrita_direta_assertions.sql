-- O vendedor nao grava o proprio combo nem escolhe o proprio XP de liga.
-- pre-migration: SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='combo_tracking' AND policyname='Users can update own combo_tracking') THEN 1 ELSE 0 END
--
-- Transacao propria (BEGIN/ROLLBACK). Rodar SEM --single-transaction.
BEGIN;

-- tier e unico e vai de 1 a 5: usa as ligas que existem e so completa o que faltar.
INSERT INTO public.leagues (name, tier) VALUES ('__teste_entrada__', 1), ('__teste_topo__', 5)
ON CONFLICT (tier) DO NOTHING;
INSERT INTO public.salespeople (name, auth_user_id)
VALUES ('__teste_vendedor_combo__', '00000000-0000-4000-8000-00000000c0b0');
INSERT INTO public.combo_tracking (salesperson_id, actions_count, current_multiplier)
SELECT id, 1, 1.0 FROM public.salespeople WHERE name = '__teste_vendedor_combo__';

SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c0b0","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c0b0', true);
SET LOCAL ROLE authenticated;

DO $t$
DECLARE
  v_sp      uuid := public.get_current_salesperson_id();
  v_entrada uuid;
  v_topo    uuid;
  v_linhas  integer;
BEGIN
  SELECT id INTO v_entrada FROM public.leagues ORDER BY tier ASC LIMIT 1;
  SELECT id INTO v_topo FROM public.leagues ORDER BY tier DESC LIMIT 1;

  -- 1. UPDATE do proprio combo nao alcanca linha nenhuma.
  UPDATE public.combo_tracking SET current_multiplier = 3.0 WHERE salesperson_id = v_sp;
  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  IF v_linhas <> 0 THEN
    RAISE EXCEPTION 'combo_ainda_atualizavel_pelo_vendedor';
  END IF;

  -- 2. INSERT do proprio combo e recusado.
  BEGIN
    INSERT INTO public.combo_tracking (salesperson_id, combo_date, current_multiplier)
    VALUES (v_sp, CURRENT_DATE - 1, 3.0);
    RAISE EXCEPTION 'combo_ainda_inseravel_pelo_vendedor';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- 3. Entrada em liga ja com XP e recusada.
  BEGIN
    INSERT INTO public.league_members (salesperson_id, league_id, weekly_xp)
    VALUES (v_sp, v_entrada, 999999);
    RAISE EXCEPTION 'liga_aceitou_xp_inicial_do_vendedor';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- 4. Entrada direto em liga superior e recusada.
  BEGIN
    INSERT INTO public.league_members (salesperson_id, league_id) VALUES (v_sp, v_topo);
    RAISE EXCEPTION 'liga_aceitou_entrada_direta_no_topo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- 5. A entrada que a tela faz continua funcionando.
  INSERT INTO public.league_members (salesperson_id, league_id, weekly_xp)
  VALUES (v_sp, v_entrada, 0);
END
$t$;

ROLLBACK;
