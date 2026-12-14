-- 20261221000000_revoga_anon_em_tabelas_e_views_abertas.sql
--
-- Fecha o furo de exposicao anonima aberto pelo F3911
-- (supabase/migrations/20261208451000_event_trigger_revoga_anon.sql).
--
-- Diagnostico (producao, 2026-12-14):
--   * O schema `public` tem DEFAULT PRIVILEGES que concedem arwdxtm a `anon`.
--     Todo objeto novo nasce gravavel por anonimo.
--   * O event trigger `revoga_anon_em_ddl_public` so age em DDL NOVO
--     (pg_event_trigger_ddl_commands). Ele nunca corrigiu o passado.
--   * A serie 20261220000900..20261220001700 (lotes revoke_anon_lote_191..198)
--     consta no ledger como aplicada, mas o unico arquivo que existe
--     (20261220000900_revoke_anon_lote_191.sql, na PR #1425) e DOCUMENTAL:
--     ele proprio declara que nao reescreve o SQL original. Os lotes
--     01000..01700 nao tem arquivo em lugar nenhum.
--   => o REVOKE nunca rodou. ACL em producao mostra
--      anon=arwdxtm/postgres nessas 9 views (grant nominal, nao herdado de PUBLIC:
--      has_table_privilege('public', ...) = false).
--
-- Escopo fechado: 2 tabelas + 9 views ainda gravaveis/legiveis por `anon`.
--
-- Decisao por objeto:
--   * 9 views .................. REVOKE ALL FROM anon.
--       Nenhum consumidor anonimo existe (todos via client autenticado em
--       src/hooks/** e supabase/functions/**). security_invoker=true em 8 delas;
--       race_leaderboard_view e DEFINER e por isso e a mais critica.
--       sales_with_markup expoe unit_cost/total_cost/margin_amount/markup_pct;
--       conversation_insights_summary e follow_up_audit_view expoem user_id.
--   * designs_inbound .......... REVOKE ALL FROM anon.
--       A migration 20261125150000_designs_inbound.sql concede apenas
--       authenticated e service_role. O upsert de receive-design-sync/index.ts
--       roda com SUPABASE_SERVICE_ROLE_KEY. Colunas seller_email e raw_payload
--       sao dado pessoal (LGPD).
--   * error_logs ............... REVOKE ALL FROM anon, depois GRANT INSERT.
--       src/lib/errorTracking.ts:100 grava com o client do usuario: um erro
--       antes do login roda como `anon`. A policy "anon can insert error logs"
--       existe justamente para isso. O insert nao encadeia .select(), portanto
--       so precisa de INSERT. SELECT/UPDATE/DELETE expoem user_id, metadata e
--       stack_trace sem contrapartida.
--
-- Estilo: mede antes, age, mede depois, idempotente, falha fechado.
-- Nada e aplicado em producao por esta PR: regra 8 (DDL) exige aprovacao do dono.

DO $revoga_anon_objetos_abertos$
DECLARE
  v_views CONSTANT text[] := ARRAY[
    'competitive_ranking',
    'conversation_insights_summary',
    'engagement_score_leaderboard',
    'follow_up_audit_view',
    'race_leaderboard_view',
    'race_spectator_view',
    'revenue_forecast_view',
    'sales_with_markup',
    'sequence_variant_performance'
  ];
  v_obj   text;
  v_antes int;
  v_depois int;
  v_residuo text;
BEGIN
  -- 1) Views: nenhum consumidor anonimo.
  FOREACH v_obj IN ARRAY v_views LOOP
    IF to_regclass(format('public.%I', v_obj)) IS NULL THEN
      RAISE NOTICE 'view public.% ausente neste banco, nada a revogar', v_obj;
      CONTINUE;
    END IF;

    SELECT count(*) INTO v_antes
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', format('public.%I', v_obj), p.priv);

    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', v_obj);

    SELECT count(*) INTO v_depois
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', format('public.%I', v_obj), p.priv);

    RAISE NOTICE 'view public.%: privilegios de anon % -> %', v_obj, v_antes, v_depois;
  END LOOP;

  -- 2) designs_inbound: escrita exclusiva de service_role.
  IF to_regclass('public.designs_inbound') IS NULL THEN
    RAISE NOTICE 'tabela public.designs_inbound ausente neste banco, nada a revogar';
  ELSE
    SELECT count(*) INTO v_antes
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', 'public.designs_inbound', p.priv);

    REVOKE ALL ON TABLE public.designs_inbound FROM anon;

    SELECT count(*) INTO v_depois
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', 'public.designs_inbound', p.priv);

    RAISE NOTICE 'tabela public.designs_inbound: privilegios de anon % -> %', v_antes, v_depois;
  END IF;

  -- 3) error_logs: anon mantem SOMENTE INSERT (captura de erro antes do login).
  IF to_regclass('public.error_logs') IS NULL THEN
    RAISE NOTICE 'tabela public.error_logs ausente neste banco, nada a revogar';
  ELSE
    SELECT count(*) INTO v_antes
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', 'public.error_logs', p.priv);

    REVOKE ALL ON TABLE public.error_logs FROM anon;
    GRANT INSERT ON TABLE public.error_logs TO anon;

    SELECT count(*) INTO v_depois
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(priv)
     WHERE has_table_privilege('anon', 'public.error_logs', p.priv);

    RAISE NOTICE 'tabela public.error_logs: privilegios de anon % -> % (INSERT preservado)', v_antes, v_depois;
  END IF;

  -- 4) Verificacao fail-closed: nenhum residuo de escrita/leitura anonima.
  SELECT string_agg(obj || '(' || priv || ')', ', ' ORDER BY obj, priv) INTO v_residuo
    FROM unnest(v_views || ARRAY['designs_inbound']::text[]) AS obj
    CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS priv
   WHERE to_regclass(format('public.%I', obj)) IS NOT NULL
     AND has_table_privilege('anon', format('public.%I', obj), priv);

  IF v_residuo IS NOT NULL THEN
    RAISE EXCEPTION 'REVOKE incompleto: anon ainda tem privilegio em %', v_residuo;
  END IF;

  IF to_regclass('public.error_logs') IS NOT NULL THEN
    SELECT string_agg(priv, ', ' ORDER BY priv) INTO v_residuo
      FROM unnest(ARRAY['SELECT', 'UPDATE', 'DELETE']) AS priv
     WHERE has_table_privilege('anon', 'public.error_logs', priv);

    IF v_residuo IS NOT NULL THEN
      RAISE EXCEPTION 'REVOKE incompleto em error_logs: anon ainda tem %', v_residuo;
    END IF;

    IF NOT has_table_privilege('anon', 'public.error_logs', 'INSERT') THEN
      RAISE EXCEPTION 'error_logs perdeu o INSERT de anon: a captura de erro antes do login quebraria';
    END IF;
  END IF;

  RAISE NOTICE 'OK: 9 views + designs_inbound fechadas para anon; error_logs mantem apenas INSERT';
END
$revoga_anon_objetos_abertos$;

COMMENT ON TABLE public.error_logs IS
  'Log de erros do cliente. anon tem apenas INSERT (captura antes do login); SELECT/UPDATE/DELETE exigem role autenticada. Ver 20261221000000_revoga_anon_em_tabelas_e_views_abertas.sql.';