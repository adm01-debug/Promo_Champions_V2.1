-- A liga semanal de /arena precisa de alguem que alimente league_members.weekly_xp.
-- pre-migration: SELECT CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='tr_sync_weekly_xp' AND tgrelid='public.xp_history'::regclass AND NOT tgisinternal) THEN 1 ELSE 0 END
--
-- Contexto: o unico trigger vivo de public.xp_history era tr_sync_total_xp
-- (supabase/schema.sql:29033), que so grava public.salesperson_xp. Nada somava
-- weekly_xp, entao o ranking de ligas da tela era um ranking de zeros. A
-- migration 20270128000000 pendura private.sync_weekly_xp_from_history().
--
-- Transacao propria (BEGIN/ROLLBACK): as asserções de comportamento gravam
-- vendedor, liga e XP de mentira e desfazem tudo no final. Rodar SEM
-- --single-transaction.
BEGIN;

DO $t$
DECLARE
  v_tgenabled "char";
  v_def       text;
  v_acl       text;
BEGIN
  -- 1. O trigger existe em public.xp_history e esta habilitado.
  SELECT tgenabled INTO v_tgenabled
  FROM pg_trigger
  WHERE tgname = 'tr_sync_weekly_xp'
    AND tgrelid = 'public.xp_history'::regclass
    AND NOT tgisinternal;

  IF v_tgenabled IS NULL THEN
    RAISE EXCEPTION 'liga_semanal_sem_alimentador: tr_sync_weekly_xp nao existe em public.xp_history';
  END IF;
  IF v_tgenabled = 'D' THEN
    RAISE EXCEPTION 'liga_semanal_com_alimentador_desligado: tr_sync_weekly_xp esta DISABLED';
  END IF;

  -- 2. O corpo nao pode voltar a INSERIR em league_members: INSERT sem
  --    league_id (NOT NULL sem default, schema.sql:2756) levanta 23502 para
  --    vendedor sem inscricao e desfaz a gravacao de XP dele. Foi por isso que
  --    private.sync_weekly_xp() nao pode ser pendurada verbatim.
  SELECT pg_get_functiondef('private.sync_weekly_xp_from_history()'::regprocedure) INTO v_def;
  IF position('INSERT INTO public.league_members' in v_def) > 0 THEN
    RAISE EXCEPTION 'liga_semanal_voltou_a_inserir_inscricao: INSERT em league_members derruba o XP de vendedor sem liga';
  END IF;
  IF position('weekly_xp = weekly_xp + NEW.xp_amount' in v_def) = 0 THEN
    RAISE EXCEPTION 'liga_semanal_perdeu_a_soma_de_weekly_xp';
  END IF;

  -- 3. Funcao SECURITY DEFINER chamada por trigger nao pode ficar executavel
  --    por anon/authenticated.
  IF has_function_privilege('anon', 'private.sync_weekly_xp_from_history()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'private.sync_weekly_xp_from_history()', 'EXECUTE') THEN
    SELECT coalesce(array_to_string(proacl, ','), '') INTO v_acl
    FROM pg_proc WHERE oid = 'private.sync_weekly_xp_from_history()'::regprocedure;
    RAISE EXCEPTION 'liga_semanal_acl_inesperada_%', v_acl;
  END IF;
END
$t$;

DO $t$
DECLARE
  v_league_id uuid;
  v_inscrito  uuid;
  v_sem_liga  uuid;
  v_weekly    integer;
  v_total     integer;
  v_linhas    integer;
BEGIN
  INSERT INTO public.leagues (name, tier) VALUES ('__teste_liga_semanal__', 1) RETURNING id INTO v_league_id;
  INSERT INTO public.salespeople (name) VALUES ('__teste_inscrito__') RETURNING id INTO v_inscrito;
  INSERT INTO public.salespeople (name) VALUES ('__teste_sem_liga__') RETURNING id INTO v_sem_liga;
  INSERT INTO public.league_members (salesperson_id, league_id) VALUES (v_inscrito, v_league_id);

  -- (a) XP de vendedor inscrito soma em weekly_xp.
  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, description)
  VALUES (v_inscrito, 50, 'sale', '__teste__'), (v_inscrito, 30, 'challenge', '__teste__');

  SELECT weekly_xp INTO v_weekly FROM public.league_members WHERE salesperson_id = v_inscrito;
  IF v_weekly IS DISTINCT FROM 80 THEN
    RAISE EXCEPTION 'liga_semanal_nao_somou: weekly_xp=% esperado 80', v_weekly;
  END IF;

  -- (b) O XP total continua subindo: tr_sync_total_xp nao foi afetado.
  SELECT total_xp INTO v_total FROM public.salesperson_xp WHERE salesperson_id = v_inscrito;
  IF v_total IS DISTINCT FROM 80 THEN
    RAISE EXCEPTION 'xp_total_quebrado_pelo_alimentador_de_liga: total_xp=% esperado 80', v_total;
  END IF;

  -- (c) Vendedor SEM inscricao: nenhum erro, nenhuma linha criada, XP gravado.
  --     Esta e a assercao que trava a regressao do 23502.
  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, description)
  VALUES (v_sem_liga, 40, 'sale', '__teste__');

  SELECT count(*) INTO v_linhas FROM public.league_members WHERE salesperson_id = v_sem_liga;
  IF v_linhas <> 0 THEN
    RAISE EXCEPTION 'liga_semanal_criou_inscricao_sozinha: % linha(s) para vendedor fora de liga', v_linhas;
  END IF;

  SELECT total_xp INTO v_total FROM public.salesperson_xp WHERE salesperson_id = v_sem_liga;
  IF v_total IS DISTINCT FROM 40 THEN
    RAISE EXCEPTION 'xp_de_vendedor_sem_liga_foi_desfeito: total_xp=% esperado 40', v_total;
  END IF;
END
$t$;

ROLLBACK;
