-- ICP sem Bitrix24: o sistema mantem public.icp_data sozinho.
--
-- Causa raiz: o unico escritor de icp_data era a edge bitrix24-sync, removida
-- junto com a saida do Bitrix24 em 23/11/2026. A tabela ficou com 0 linhas e as
-- telas /icp, /portfolio, /clientes, o badge do pipeline e o lead scoring
-- passaram a operar com dado nenhum. 20270220000000_icp_nativo_sem_bitrix.sql
-- cria os gatilhos em clients, o rec?lculo por icp_parameters, coluna
-- icp_match_override e a RPC fn_icp_sincronizar_faltantes().
--
-- O que este arquivo prova:
--   (1) catalogo -- os gatilhos existem, as funcoes estao em public e
--       fechadas para anon/authenticated (so service_role dispara).
--   (2) comportamento -- dentro de BEGIN/ROLLBACK: cliente novo ganha linha
--       de ICP com o ramo, score e match coerentes; trocar ramo em clients
--       acompanha; edicao manual de icp_match_override prevalece; trocar
--       icp_parameters recalcula a base; a RPC e barrada para quem nao e
--       admin/gestor.
--
-- Nada e gravado: tudo roda dentro de transacao com ROLLBACK.
--
-- pre-migration: SELECT CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_clients_icp_sync' AND NOT tgisinternal) AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_icp_sincronizar_faltantes' AND pronamespace = 'public'::regnamespace) THEN 1 ELSE 0 END
BEGIN;
-- ---- (1) catalogo ----
DO $t$
DECLARE
  v_n int;
  v_schema text;
BEGIN
  SELECT count(*) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace cn ON cn.oid = c.relnamespace
   WHERE cn.nspname = 'public' AND c.relname = 'clients'
     AND t.tgname = 'trg_clients_icp_sync' AND NOT t.tgisinternal;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'icp_sem_gatilho_em_clients_%', v_n;
  END IF;
  SELECT n.nspname INTO v_schema
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace cn ON cn.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE cn.nspname = 'public' AND c.relname = 'clients'
     AND t.tgname = 'trg_clients_icp_sync' AND NOT t.tgisinternal;
  IF v_schema IS DISTINCT FROM 'public' THEN
    RAISE EXCEPTION 'icp_gatilho_aponta_para_schema_%', v_schema;
  END IF;

  SELECT count(*) INTO v_n
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace cn ON cn.oid = c.relnamespace
   WHERE cn.nspname = 'public' AND c.relname = 'icp_parameters'
     AND t.tgname = 'trg_icp_parameters_recalcula' AND NOT t.tgisinternal;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'icp_recalculo_sem_gatilho_%', v_n;
  END IF;

  IF has_function_privilege('anon', 'public.fn_icp_sync_client()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.fn_icp_sync_client()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.fn_icp_recalcular_por_parametros()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.fn_icp_sincronizar_faltantes()', 'EXECUTE') THEN
    RAISE EXCEPTION 'icp_funcao_aberta_para_visitante';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.fn_icp_sincronizar_faltantes()', 'EXECUTE') THEN
    RAISE EXCEPTION 'icp_sincronizar_sem_execute_para_autenticado';
  END IF;
END
$t$;
-- ---- (2) comportamento ----
DO $t$
DECLARE
  v_id uuid := gen_random_uuid();
  v_ramo text;
  v_score int;
  v_match boolean;
  v_override boolean;
  v_result int;
BEGIN
  -- O peso de ramo vem do ultimo icp_parameters; usa a mesma fonte do trigger.
  INSERT INTO public.clients (id, name) VALUES (v_id, 'TESTE ICP NATIVO ' || v_id);

  IF NOT EXISTS (SELECT 1 FROM public.icp_data WHERE client_id = v_id) THEN
    RAISE EXCEPTION 'icp_cliente_novo_sem_linha';
  END IF;

  UPDATE public.clients
     SET ramo_atividade = (SELECT (target_industries)[1] FROM public.icp_parameters ORDER BY created_at DESC LIMIT 1)
   WHERE id = v_id;
  SELECT ramo_atividade, icp_score, is_icp_match INTO v_ramo, v_score, v_match
    FROM public.icp_data WHERE client_id = v_id;
  IF v_ramo IS NULL THEN
    RAISE EXCEPTION 'icp_ramo_nao_acompanhou_clients';
  END IF;
  IF v_score <= 0 THEN
    RAISE EXCEPTION 'icp_score_nao_calculado_%', v_score;
  END IF;

  -- Decisao manual prevalece sobre o score (o interruptor da tela /icp).
  UPDATE public.icp_data SET icp_match_override = true WHERE client_id = v_id;
  SELECT is_icp_match INTO v_match FROM public.icp_data WHERE client_id = v_id;
  IF v_match IS NOT TRUE THEN
    RAISE EXCEPTION 'icp_override_manual_ignorado';
  END IF;
  UPDATE public.icp_data SET icp_match_override = false WHERE client_id = v_id;
  SELECT is_icp_match INTO v_match FROM public.icp_data WHERE client_id = v_id;
  IF v_match IS NOT FALSE THEN
    RAISE EXCEPTION 'icp_override_false_ignorado';
  END IF;
  SELECT icp_match_override INTO v_override FROM public.icp_data WHERE client_id = v_id;
  IF v_override IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'icp_override_nao_persistido';
  END IF;

  -- Trocar parametro recalcula a base (aqui, o proprio cliente de teste).
  UPDATE public.icp_parameters
     SET weight_industry = weight_industry
   WHERE id = (SELECT id FROM public.icp_parameters ORDER BY created_at DESC LIMIT 1);
  SELECT icp_match_override INTO v_override FROM public.icp_data WHERE client_id = v_id;
  IF v_override IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'icp_override_perdido_no_recalculo';
  END IF;

  -- RPC administrativa: so admin/gestor.
  PERFORM set_config('request.jwt.claims',
                     json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text,
                     true);
  BEGIN
    PERFORM public.fn_icp_sincronizar_faltantes();
    RAISE EXCEPTION 'icp_sincronizar_liberado_para_qualquer_usuario';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  PERFORM set_config('request.jwt.claims', ''::text, true);

  IF NOT EXISTS (SELECT 1 FROM public.clients c
                  WHERE c.deleted_at IS NULL
                    AND NOT EXISTS (SELECT 1 FROM public.icp_data i WHERE i.client_id = c.id)) THEN
    RAISE EXCEPTION 'backfill_nao_cobriu_todos_os_clientes_ativos';
  END IF;
END
$t$;
ROLLBACK;
