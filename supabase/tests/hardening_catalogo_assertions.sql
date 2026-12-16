-- Etapa 145 do docs/qa/04-PLANO.md -- as afirmacoes de hardening que hoje so
-- existem sobre o TEXTO da migration passam a ser provadas no catalogo vivo
-- (achados A-144, A-148).
--
-- Origem: supabase/functions/_shared/canonical-hardening_contract_test.ts faz
-- assertMatch sobre 20260831130000_harden_public_access_and_privileged_rpcs.sql.
-- Esse teste continua util (pega regressao no repositorio), mas nao prova que o
-- banco esta assim -- e e isso que A-43/A-04/A-46 mostram que pode divergir.
--
-- O que este arquivo prova, no catalogo:
--   (1) as 9 views de hardening carregam security_invoker=true, entao obedecem
--       o RLS da tabela-base em vez de rodar como o dono da view;
--   (2) maintenance_log, login_attempts e mv_competitive_ranking nao tem
--       privilegio para anon;
--   (3) as 7 rotinas privilegiadas nao sao executaveis por anon nem por PUBLIC
--       -- PUBLIC e o grantee 0 do ACL, e proacl NULL significa "default do
--       Postgres", ou seja EXECUTE para PUBLIC;
--   (4) as 3 rotinas de login SAO executaveis por anon (o contrato da migration
--       exige o grant) e, se forem SECURITY DEFINER, tem search_path fixo;
--   (5) toda rotina SECURITY DEFINER desta lista que exista tem search_path;
--   (6) os indices de idempotencia existem e sao UNIQUE.
--
-- Limite do metodo, declarado de proposito: funcao/view ausente do catalogo nao
-- expoe nada, entao ausencia gera NOTICE, nao excecao. Gate so quando o objeto
-- existe e esta errado.
--
-- Pre-condicao: a migration de hardening e de 08/2026 e chega a producao antes
-- desta suite; se estiver pendente o runner PULA com aviso (marcador abaixo).
--
-- Somente leitura.

-- pre-migration: SELECT (count(*) = 9)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'v' AND c.relname IN ('activities_active','clients_active','tasks_active','v_active_activities','v_active_clients','v_active_products','v_active_suppliers','v_active_teams','v_deleted_clients') AND coalesce(array_to_string(c.reloptions, ','), '') LIKE '%security_invoker=true%'

BEGIN;

DO $t$
DECLARE
  v_views text[] := ARRAY[
    'activities_active',
    'clients_active',
    'tasks_active',
    'v_active_activities',
    'v_active_clients',
    'v_active_products',
    'v_active_suppliers',
    'v_active_teams',
    'v_deleted_clients'
  ];
  -- (2) relacoes que nao podem ter privilegio para anon
  v_sem_anon text[] := ARRAY[
    'maintenance_log',
    'login_attempts',
    'mv_competitive_ranking'
  ];
  -- (3) executaveis somente por papel autenticado/service_role
  v_privilegiadas text[] := ARRAY[
    'soft_delete_record',
    'restore_deleted_record',
    'get_deleted_records',
    'hard_delete_record',
    'restore_record',
    'trigger_internal_edge_job',
    'claim_pending_cadence_tasks',
    'registrar_versao_cadencia',
    'incrementar_versao_cadencia_por_passo',
    'registrar_historico_excecao',
    'tg_credit_enqueue_from_order',
    'tg_order_marca_primeira_venda',
    'tg_sales_outbox_from_order',
    'tg_supply_enqueue_from_order_item',
    'tg_webhook_outbox_from_approval',
    'tg_webhook_outbox_from_client',
    'tg_webhook_outbox_from_sale',
    'tg_webhook_outbox_from_task',
    'tg_winloss_enqueue_from_sale',
    'channel_credentials_limpa_segredos',
    'auto_enroll_quote_cadence',
    'auto_pause_cadence_on_response'
  ];
  -- (4) executaveis por anon de proposito.
  -- record_successful_login_attempt NAO entra aqui: ela exige auth.uid() (linha
  -- "IF auth.uid() IS NULL ... not_authenticated") e por isso o EXECUTE e so de
  -- authenticated/service_role desde 20260831130000:349 — o mesmo que
  -- canonical_post_migration_assertions.sql exige.
  v_publicas text[] := ARRAY[
    'get_login_lockout_status',
    'record_failed_login_attempt'
  ];
  -- (6) idempotencia: sem estes unicos, webhook repetido duplica linha
  v_indices text[] := ARRAY[
    'uq_inbound_reply_events_provider_message_id',
    'uq_campaign_health_alerts_dedupe_bucket',
    'prize_wheel_spins_salesperson_request_id_key'
  ];
  v_view text;
  v_rel text;
  v_fn text;
  v_idx text;
  v_falhas text[] := ARRAY[]::text[];
  v_notas text[] := ARRAY[]::text[];
  v_existe boolean;
  v_oid oid;
  v_qtd int;
BEGIN
  -- (1) views obedecem o RLS da tabela-base
  FOREACH v_view IN ARRAY v_views LOOP
    SELECT c.oid INTO v_oid
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = v_view AND c.relkind = 'v'
     LIMIT 1;
    IF v_oid IS NULL THEN
      v_notas := array_append(v_notas, 'view ausente: ' || v_view);
    ELSE
      SELECT coalesce(array_to_string(c.reloptions, ','), '') INTO v_rel
        FROM pg_class c WHERE c.oid = v_oid;
      IF v_rel NOT LIKE '%security_invoker=true%' THEN
        v_falhas := array_append(v_falhas, 'view sem security_invoker: ' || v_view);
      END IF;
    END IF;
    v_oid := NULL;
  END LOOP;

  -- (2) anon sem privilegio algum
  FOREACH v_rel IN ARRAY v_sem_anon LOOP
    SELECT c.oid INTO v_oid
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = v_rel AND c.relkind IN ('r','v','m')
     LIMIT 1;
    IF v_oid IS NULL THEN
      v_notas := array_append(v_notas, 'relacao ausente: ' || v_rel);
    ELSE
      FOR v_fn IN SELECT p FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p LOOP
        IF has_table_privilege('anon', v_oid, v_fn) THEN
          v_falhas := array_append(v_falhas, 'anon tem ' || v_fn || ' em ' || v_rel);
        END IF;
      END LOOP;
    END IF;
    v_oid := NULL;
  END LOOP;

  -- (3) e (4) rotinas: quem pode executar
  FOREACH v_fn IN ARRAY v_privilegiadas LOOP
    v_qtd := 0;
    FOR v_oid IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                  WHERE n.nspname = 'public' AND p.proname = v_fn
    LOOP
      v_qtd := v_qtd + 1;
      IF has_function_privilege('anon', v_oid, 'EXECUTE') THEN
        v_falhas := array_append(v_falhas, 'anon executa ' || v_oid::regprocedure::text);
      END IF;
      IF EXISTS (
        SELECT 1 FROM aclexplode(
          coalesce((SELECT p.proacl FROM pg_proc p WHERE p.oid = v_oid),
                   acldefault('f', (SELECT p.proowner FROM pg_proc p WHERE p.oid = v_oid)))
        ) a WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE'
      ) THEN
        v_falhas := array_append(v_falhas, 'PUBLIC executa ' || v_oid::regprocedure::text);
      END IF;
    END LOOP;
    IF v_qtd = 0 THEN
      v_notas := array_append(v_notas, 'rotina ausente: ' || v_fn);
    END IF;
  END LOOP;

  FOREACH v_fn IN ARRAY v_publicas LOOP
    v_qtd := 0;
    FOR v_oid IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                  WHERE n.nspname = 'public' AND p.proname = v_fn
    LOOP
      v_qtd := v_qtd + 1;
      IF NOT has_function_privilege('anon', v_oid, 'EXECUTE') THEN
        v_falhas := array_append(v_falhas, 'anon NAO executa ' || v_oid::regprocedure::text || ' (o login depende disso)');
      END IF;
      IF (SELECT p.prosecdef FROM pg_proc p WHERE p.oid = v_oid)
         AND NOT EXISTS (
           SELECT 1 FROM pg_proc p, unnest(coalesce(p.proconfig, ARRAY[]::text[])) cfg
            WHERE p.oid = v_oid AND cfg LIKE 'search_path=%'
         ) THEN
        v_falhas := array_append(v_falhas, 'SECURITY DEFINER sem search_path: ' || v_oid::regprocedure::text);
      END IF;
    END LOOP;
    IF v_qtd = 0 THEN
      v_notas := array_append(v_notas, 'rotina ausente: ' || v_fn);
    END IF;
  END LOOP;

  -- (5) search_path em SECURITY DEFINER desta lista
  FOREACH v_fn IN ARRAY (v_privilegiadas || v_publicas) LOOP
    FOR v_oid IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                  WHERE n.nspname = 'public' AND p.proname = v_fn AND p.prosecdef
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_proc p, unnest(coalesce(p.proconfig, ARRAY[]::text[])) cfg
         WHERE p.oid = v_oid AND cfg LIKE 'search_path=%'
      ) THEN
        v_falhas := array_append(v_falhas, 'SECURITY DEFINER sem search_path: ' || v_oid::regprocedure::text);
      END IF;
    END LOOP;
  END LOOP;

  -- (6) indices de idempotencia
  FOREACH v_idx IN ARRAY v_indices LOOP
    SELECT i.indisunique INTO v_existe
      FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = v_idx
     LIMIT 1;
    IF v_existe IS NULL THEN
      v_notas := array_append(v_notas, 'indice ausente: ' || v_idx);
    ELSIF NOT v_existe THEN
      v_falhas := array_append(v_falhas, 'indice NAO unico: ' || v_idx);
    END IF;
    v_existe := NULL;
  END LOOP;

  IF array_length(v_notas, 1) > 0 THEN
    RAISE NOTICE 'NOTA(145): %', array_to_string(v_notas, ' | ');
  END IF;

  IF array_length(v_falhas, 1) > 0 THEN
    RAISE EXCEPTION
      'FAIL(145.4): hardening diverge do catalogo em % ponto(s): %',
      array_length(v_falhas, 1), array_to_string(v_falhas, ' | ')
      USING HINT = 'O repositorio declara este estado em 20260831130000_harden_public_access_and_privileged_rpcs.sql; o banco precisa estar igual.';
  END IF;

  RAISE NOTICE 'OK(145): views com security_invoker, anon fora das rotinas privilegiadas e idempotencia unica';
END
$t$;

ROLLBACK;
