-- Pós-condições executáveis dentro da mesma transação das migrations.
-- Este arquivo não altera estado; qualquer divergência aborta a simulação.
DO $$
DECLARE
  v_count integer;
  v_definition text;
BEGIN
  SELECT count(*)
    INTO v_count
    FROM pg_class AS c
    JOIN pg_namespace AS n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public'
     AND c.relname IN (
       'activities_active', 'clients_active', 'tasks_active',
       'v_active_activities', 'v_active_clients', 'v_active_products',
       'v_active_suppliers', 'v_active_teams', 'v_deleted_clients'
     )
     AND c.reloptions @> ARRAY['security_invoker=true'];
  IF v_count <> 9 THEN
    RAISE EXCEPTION 'expected_9_security_invoker_views_got_%', v_count;
  END IF;

  IF has_table_privilege('anon', 'public.activities_active', 'SELECT')
     OR has_table_privilege('anon', 'public.clients_active', 'SELECT')
     OR has_table_privilege('anon', 'public.mv_competitive_ranking', 'SELECT') THEN
    RAISE EXCEPTION 'anon_internal_view_access_still_present';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        policyname IN (
          'Users can view active activities',
          'Users can view active clients',
          'Users can view active products',
          'Users can view active suppliers',
          'Users can view active teams',
          'anon can insert login attempts',
          'anon can read own login attempts',
          'Deny writes to non-service on maintenance_log'
        )
      )
  ) THEN
    RAISE EXCEPTION 'legacy_permissive_policy_still_present';
  END IF;

  IF has_table_privilege('anon', 'public.login_attempts', 'SELECT')
     OR has_table_privilege('anon', 'public.login_attempts', 'INSERT')
     OR has_table_privilege('anon', 'public.maintenance_log', 'DELETE') THEN
    RAISE EXCEPTION 'anon_raw_log_access_still_present';
  END IF;

  -- So `record_failed_login_attempt` e pre-login de verdade (a tela de login
  -- grava a falha antes de existir sessao). `get_login_lockout_status` TAMBEM e
  -- chamado antes de existir sessao (useLoginRateLimiter consulta o bloqueio
  -- logo apos o signIn falhar) e por isso precisa de anon: sem ele o front cai
  -- em fail-open e o aviso de conta bloqueada desaparece. A enumeracao que o
  -- 20270106000000 tentou fechar passou a ser barrada DENTRO da funcao desde o
  -- 20270114000000 (sem auth.uid(), p_email tem de casar com o e-mail do JWT;
  -- acima de 20 consultas por minuto devolve rate_limit_exceeded), e o GRANT
  -- foi reaplicado pelo 20270118000000. `record_successful_login_attempt`
  -- exige auth.uid() e so roda com sessao desde 20260831130000 — essa sim
  -- continua negada para anon.
  IF NOT has_function_privilege(
       'anon', 'public.record_failed_login_attempt(text,text,text)', 'EXECUTE'
     )
     OR NOT has_function_privilege(
       'anon', 'public.get_login_lockout_status(text)', 'EXECUTE'
     )
     OR has_function_privilege(
       'anon', 'public.record_successful_login_attempt(text)', 'EXECUTE'
     )
     OR NOT has_function_privilege(
       'authenticated', 'public.record_successful_login_attempt(text)', 'EXECUTE'
     )
     OR NOT has_function_privilege(
       'authenticated', 'public.get_login_lockout_status(text)', 'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'login_rpc_acl_mismatch';
  END IF;

  IF has_function_privilege(
       'anon', 'public.claim_pending_cadence_tasks(date,integer)', 'EXECUTE'
     )
     OR has_function_privilege(
       'authenticated', 'public.claim_pending_cadence_tasks(date,integer)', 'EXECUTE'
     )
     OR NOT has_function_privilege(
       'service_role', 'public.claim_pending_cadence_tasks(date,integer)', 'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'claim_pending_acl_mismatch';
  END IF;

  IF has_function_privilege(
       'anon', 'public.hard_delete_record(text,uuid,uuid)', 'EXECUTE'
     )
     OR NOT has_function_privilege(
       'authenticated', 'public.hard_delete_record(text,uuid,uuid)', 'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'soft_delete_helper_acl_mismatch';
  END IF;

  IF to_regprocedure('public.spin_prize_wheel(uuid)') IS NULL
     OR to_regprocedure(
       'public.route_unassigned_client_portfolio(uuid,text,uuid,text)'
     ) IS NULL
     OR to_regprocedure(
       'public.reassign_inactive_client_portfolio(uuid,uuid,timestamptz,uuid,integer,text)'
     ) IS NULL THEN
    RAISE EXCEPTION 'pending_business_rpc_missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'campaign_health_alerts'
      AND column_name = 'dedupe_bucket'
  ) OR NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'prize_wheel_spins'
      AND column_name = 'request_id'
  ) THEN
    RAISE EXCEPTION 'pending_business_column_missing';
  END IF;

  SELECT count(*)
    INTO v_count
    FROM pg_indexes
   WHERE schemaname = 'public'
     AND indexname IN (
       'idx_activities_deleted_by_fk',
       'idx_client_churn_alerts_state_last_task_id_fk',
       'idx_experiment_assignments_experiment_id_fk',
       'idx_experiment_assignments_variant_id_fk',
       'idx_experiment_variants_experiment_id_fk',
       'idx_products_deleted_by_fk',
       'idx_slow_query_alerts_acknowledged_by_fk',
       'idx_suppliers_deleted_by_fk',
       'idx_teams_deleted_by_fk'
     );
  IF v_count <> 9 THEN
    RAISE EXCEPTION 'expected_9_fk_indexes_got_%', v_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'slow_query_alerts_active_uk'
      AND indexdef ILIKE '%UNIQUE%'
      AND indexdef ILIKE '%(query_hash)%'
      AND indexdef ILIKE '%acknowledged_at IS NULL%'
  ) OR NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'cron_failure_alerts_unique'
      AND indexdef ILIKE '%UNIQUE%'
      AND indexdef ILIKE '%(jobid, start_time)%'
  ) THEN
    RAISE EXCEPTION 'cron_conflict_unique_indexes_missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id IN (
      'avatars', 'call-recordings', 'quote-pdfs',
      'report-exports', 'report-snapshots'
    )
      AND (file_size_limit IS NULL OR allowed_mime_types IS NULL)
  ) OR NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'winloss-reports'
      AND public IS FALSE
      AND file_size_limit = 5242880
      -- 20270254000000: o relatorio de Win/Loss deixou de ser Markdown e passou
      -- a ser PDF de verdade; o bucket acompanha o MIME que a function envia.
      --
      -- O MIME esperado vem do ledger, nao e fixo. Motivo: esta suite roda na PR
      -- CONTRA PRODUCAO, e producao so recebe a migration depois do merge (via
      -- auto-apply-migrations). Fixar 'application/pdf' aqui faz a assercao
      -- recusar a propria PR que a introduz — foi o que derrubou o job em
      -- 18/12 com storage_hardening_incomplete. O marcador `-- pre-migration:`
      -- do runner nao serve: ele pula o ARQUIVO inteiro, e isso silenciaria as
      -- outras ~190 assercoes canonicas por causa de um bucket.
      -- Com a versao fora do ledger o certo ainda e 'text/markdown'; com ela
      -- registrada passa a ser obrigatorio 'application/pdf'. A assercao nao
      -- afrouxa em nenhum dos dois estados e se corrige sozinha no merge.
      --
      -- A versao e lida por sufixo, nunca pela literal: a migration nasceu como
      -- 20270152000000 (#1619), passou por 20270217000000 e chegou a
      -- 20270254000000 na consolidacao das PRs travadas. O nome que o ledger
      -- guarda e o do arquivo, entao so o sufixo `winloss_reports_aceita_pdf`
      -- sobrevive a qualquer renumeracao futura.
      AND allowed_mime_types = CASE
        WHEN EXISTS (
          SELECT 1
          FROM supabase_migrations.schema_migrations
          WHERE name LIKE '%winloss_reports_aceita_pdf'
        ) THEN ARRAY['application/pdf']::text[]
        ELSE ARRAY['text/markdown']::text[]
      END
  ) OR NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'call-recordings'
      AND allowed_mime_types @> ARRAY['audio/m4a', 'audio/vnd.wave']::text[]
  ) THEN
    RAISE EXCEPTION 'storage_hardening_incomplete';
  END IF;

  SELECT pg_get_functiondef('public.detect_slow_queries(double precision,bigint)'::regprocedure)
    INTO v_definition;
  IF v_definition NOT LIKE '%extensions.digest%' THEN
    RAISE EXCEPTION 'detect_slow_queries_digest_not_qualified';
  END IF;

  SELECT pg_get_functiondef('public.reset_pg_stat_statements_weekly()'::regprocedure)
    INTO v_definition;
  IF v_definition NOT LIKE '%extensions.pg_stat_statements_reset%' THEN
    RAISE EXCEPTION 'pg_stat_reset_not_qualified';
  END IF;

  SELECT pg_get_functiondef('public.trigger_campaign_health_alert()'::regprocedure)
    INTO v_definition;
  IF v_definition LIKE '%rapjswienfhkobhlamxb%'
     OR v_definition NOT LIKE '%X-Cron-Secret%'
     OR v_definition NOT LIKE '%_internal_secrets%'
     OR v_definition NOT LIKE '%internal_edge_base_url_must_be_https%' THEN
    RAISE EXCEPTION 'campaign_health_trigger_not_hardened';
  END IF;

  IF to_regprocedure('public.add_salesperson_xp(uuid,integer,text)') IS NOT NULL
     AND has_function_privilege(
       'anon', 'public.add_salesperson_xp(uuid,integer,text)', 'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'anon_public_add_salesperson_xp_still_allowed';
  END IF;

  IF to_regprocedure('private.add_salesperson_xp(uuid,integer,text)') IS NOT NULL
     AND (
       has_function_privilege(
         'anon', 'private.add_salesperson_xp(uuid,integer,text)', 'EXECUTE'
       )
       OR has_function_privilege(
         'authenticated', 'private.add_salesperson_xp(uuid,integer,text)', 'EXECUTE'
       )
       OR NOT has_function_privilege(
         'service_role', 'private.add_salesperson_xp(uuid,integer,text)', 'EXECUTE'
       )
     ) THEN
    RAISE EXCEPTION 'private_add_salesperson_xp_acl_mismatch';
  END IF;
END;
$$;

-- ============================================================================
-- Coerencia da gamificacao (guarda do defeito que zerou o XP em producao)
-- ============================================================================
-- Por que isso existe: `award_sale_xp` gravava a linha em xp_history e NAO
-- gravava o total em salesperson_xp (UPDATE numa tabela vazia nao faz nada).
-- O resultado era /competitivo, ranking, nivel e premio de duelo em zero para
-- todo mundo, sem nenhum teste vermelho. Corrigido pela 20261202004500
-- (UPSERT) e o retroativo entrou pela 20261202032000.
--
-- Estas asserções falham o CI se o defeito voltar. Todas valem tambem com as
-- tabelas vazias, logo nao dependem do volume de dado do ambiente.
DO $$
DECLARE
  v_definition text;
  v_thresholds jsonb;
  v_sem_credito integer;
BEGIN
  -- 1. O agregado tem de ser igual a soma do historico, vendedor por vendedor.
  -- xp_history e a fonte de verdade (resolve_weekly_matchups tambem soma ela).
  IF EXISTS (
    WITH do_historico AS (
      SELECT h.salesperson_id, SUM(h.xp_amount)::int AS total
        FROM public.xp_history h
       GROUP BY h.salesperson_id
    )
    SELECT 1
      FROM do_historico d
      FULL OUTER JOIN public.salesperson_xp a USING (salesperson_id)
     WHERE COALESCE(d.total, 0) <> COALESCE(a.total_xp, 0)
  ) THEN
    RAISE EXCEPTION 'salesperson_xp_divergente_do_historico';
  END IF;

  -- 2. O gatilho que credita no servidor tem de estar ligado em sales. Sem ele
  -- o XP volta a depender de alguem com o dashboard aberto no instante do
  -- INSERT, que era o estado anterior a 20261201200000.
  IF NOT EXISTS (
    SELECT 1
      FROM pg_trigger t
     WHERE t.tgrelid = 'public.sales'::regclass
       AND t.tgname = 'trg_award_sale_xp'
       AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'trigger_award_sale_xp_ausente_em_sales';
  END IF;

  -- 3. award_sale_xp tem de continuar fazendo UPSERT do total. Um UPDATE puro
  -- e exatamente o defeito original.
  IF to_regprocedure('public.award_sale_xp(uuid)') IS NOT NULL THEN
    SELECT pg_get_functiondef('public.award_sale_xp(uuid)'::regprocedure)
      INTO v_definition;
    IF v_definition NOT LIKE '%ON CONFLICT%' THEN
      RAISE EXCEPTION 'award_sale_xp_voltou_a_nao_gravar_total';
    END IF;
  ELSE
    RAISE EXCEPTION 'award_sale_xp_ausente';
  END IF;

  -- 4. O nivel tem de sair dos thresholds do app_config, nao de escala
  -- inventada: e o numero que a tela do vendedor mostra.
  SELECT value INTO v_thresholds FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  IF EXISTS (
    SELECT 1
      FROM public.salesperson_xp a
     WHERE a.current_level <> GREATEST(
             (SELECT count(*)
                FROM jsonb_array_elements_text(v_thresholds) AS t(v)
               WHERE v::numeric <= a.total_xp),
             1
           )
  ) THEN
    RAISE EXCEPTION 'salesperson_xp_nivel_incoerente_com_thresholds';
  END IF;

  -- 5. Informativo, nao falha: vendas ganhas reais que renderiam XP e nao tem
  -- linha no historico. Com o gatilho ligado isso tende a zero; um numero
  -- crescendo aqui significa venda ganha sem credito.
  SELECT count(*) INTO v_sem_credito
    FROM public.sales s
   WHERE s.status = ANY (ARRAY['completed', 'won', 'closed'])
     AND s.salesperson_id IS NOT NULL
     AND s.deleted_at IS NULL
     AND COALESCE(s.client_name, '') NOT LIKE '\_\_%\_\_'
     AND floor(s.amount / 1000) > 0
     AND NOT EXISTS (
       SELECT 1 FROM public.xp_history h
        WHERE h.source_type = 'sale' AND h.source_id = s.id::text
     );

  IF v_sem_credito > 0 THEN
    RAISE WARNING 'vendas ganhas reais sem credito de XP: % (esperado 0 com trg_award_sale_xp ligado)', v_sem_credito;
  END IF;
END;
$$;
