-- `ligacao.registrada` vinda do Hello vira item no historico do cliente.
--
-- Prova (20270216000000_ligacao_hello_no_historico_do_cliente.sql, regra levada
-- para o tratador do kit em 20270299000000_barramento_kit_0207.sql):
--   (1) catalogo -- a caixa tem UM tratador: o gatilho AFTER INSERT do kit
--       (trg_evento_inbox_processar) e public.eventos_tratador_do_sistema; o
--       gatilho BEFORE antigo (trg_evento_inbox_ligacao_hello) nao existe mais;
--   (2) comportamento, com um cliente sintetico dentro de BEGIN/ROLLBACK:
--       ligacao atendida de origem champions grava 1 linha em
--       client_interactions (type call, texto, sessao no metadata) e carimba
--       processado_em; o mesmo evento_id de novo nao entra (PK da caixa) e
--       outro evento da mesma sessao nao duplica; origem singu nao grava nada e
--       fica carimbada (nao e do Champions); ref de cliente inexistente nao
--       grava nada, nao derruba o recebimento e fica como ERRO ABERTO em
--       evento_inbox_erros, sem carimbo;
--   (3) reprocessar reprocessa: quando o cliente passa a existir,
--       eventos_reprocessar_entrada grava a interacao e fecha o erro;
--   (4) o caminho da edge (eventos_receber com os 6 nomes) da o mesmo resultado.
--
-- Nada e gravado: tudo roda dentro de transacao com ROLLBACK.
--
-- pre-migration: SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'eventos_tratador_do_sistema'

BEGIN;

DO $t$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
     WHERE c.relname = 'evento_inbox' AND t.tgname = 'trg_evento_inbox_processar' AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'FALHA (1): gatilho trg_evento_inbox_processar ausente';
  END IF;
  IF to_regprocedure('public.eventos_tratador_do_sistema(uuid)') IS NULL THEN
    RAISE EXCEPTION 'FALHA (1): public.eventos_tratador_do_sistema ausente';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
     WHERE c.relname = 'evento_inbox' AND t.tgname = 'trg_evento_inbox_ligacao_hello' AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'FALHA (1): trg_evento_inbox_ligacao_hello ainda existe (dois tratadores na mesma caixa)';
  END IF;
END
$t$;

DO $t$
DECLARE
  v_cli uuid;
  v_sessao uuid := gen_random_uuid();
  v_ev uuid := gen_random_uuid();
  v_ev_singu uuid := gen_random_uuid();
  v_ev_sem_cli uuid := gen_random_uuid();
  v_ev_edge uuid := gen_random_uuid();
  v_cli_depois uuid := gen_random_uuid();
  v_novo boolean;
  v_erro text;
  v_n int;
  v_txt text;
  v_proc timestamptz;
BEGIN
  INSERT INTO public.clients (name) VALUES ('Cliente teste ligacao Hello') RETURNING id INTO v_cli;

  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  VALUES (v_ev, 'ligacao.registrada', 'hello', now(),
          jsonb_build_object('hello_call_session_id', v_sessao::text, 'origem_registro_id', v_cli::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'champions', 'status', 'completed',
                             'duracao_segundos', 192, 'agente', 'Ana', 'encerrada_em', '2026-12-20T15:00:00Z'));

  SELECT count(*), max(content) INTO v_n, v_txt FROM public.client_interactions
   WHERE client_id = v_cli AND type = 'call' AND metadata->>'hello_call_session_id' = v_sessao::text;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHA (2a): esperava 1 interacao, veio %', v_n; END IF;
  IF v_txt <> 'Ligação pelo Hello: atendida (3 min 12 s) · Ana' THEN
    RAISE EXCEPTION 'FALHA (2b): texto inesperado: %', v_txt;
  END IF;
  SELECT processado_em INTO v_proc FROM public.evento_inbox WHERE evento_id = v_ev;
  IF v_proc IS NULL THEN RAISE EXCEPTION 'FALHA (2c): processado_em nao carimbado'; END IF;

  -- outro evento da mesma sessao (reenvio com outro evento_id) nao duplica
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados)
  VALUES (gen_random_uuid(), 'ligacao.registrada', 'hello',
          jsonb_build_object('hello_call_session_id', v_sessao::text, 'origem_registro_id', v_cli::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'champions', 'status', 'completed'));
  SELECT count(*) INTO v_n FROM public.client_interactions WHERE metadata->>'hello_call_session_id' = v_sessao::text;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHA (2d): sessao duplicada (%)', v_n; END IF;

  -- origem de outro sistema: nao e do Champions; fica carimbada, sem erro
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados)
  VALUES (v_ev_singu, 'ligacao.registrada', 'hello',
          jsonb_build_object('hello_call_session_id', gen_random_uuid()::text, 'origem_registro_id', v_cli::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'singu', 'status', 'missed'));
  -- cliente inexistente: nao grava, nao derruba o recebimento e vira erro aberto
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados)
  VALUES (v_ev_sem_cli, 'ligacao.registrada', 'hello',
          jsonb_build_object('hello_call_session_id', gen_random_uuid()::text, 'origem_registro_id', v_cli_depois::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'champions', 'status', 'missed'));
  SELECT count(*) INTO v_n FROM public.client_interactions WHERE client_id = v_cli;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHA (2e): gravou o que devia ignorar (%)', v_n; END IF;
  SELECT processado_em INTO v_proc FROM public.evento_inbox WHERE evento_id = v_ev_singu;
  IF v_proc IS NULL OR EXISTS (SELECT 1 FROM public.evento_inbox_erros WHERE evento_id = v_ev_singu) THEN
    RAISE EXCEPTION 'FALHA (2f): ligacao de outro sistema devia ficar carimbada e sem erro';
  END IF;
  SELECT processado_em INTO v_proc FROM public.evento_inbox WHERE evento_id = v_ev_sem_cli;
  SELECT erro INTO v_erro FROM public.evento_inbox_erros WHERE evento_id = v_ev_sem_cli AND resolvido_em IS NULL;
  IF v_proc IS NOT NULL OR v_erro IS NULL OR v_erro NOT LIKE 'ligacao_cliente_inexistente:%' THEN
    RAISE EXCEPTION 'FALHA (2g): cliente inexistente devia ficar sem carimbo e com erro aberto (erro=%)', v_erro;
  END IF;

  -- (3) o cliente passa a existir: reprocessar grava a interacao e fecha o erro
  INSERT INTO public.clients (id, name) VALUES (v_cli_depois, 'Cliente teste ligacao Hello (depois)');
  PERFORM public.eventos_reprocessar_entrada(v_ev_sem_cli);
  SELECT count(*) INTO v_n FROM public.client_interactions WHERE client_id = v_cli_depois AND type = 'call';
  SELECT processado_em INTO v_proc FROM public.evento_inbox WHERE evento_id = v_ev_sem_cli;
  IF v_n <> 1 OR v_proc IS NULL
     OR EXISTS (SELECT 1 FROM public.evento_inbox_erros WHERE evento_id = v_ev_sem_cli AND resolvido_em IS NULL) THEN
    RAISE EXCEPTION 'FALHA (3): reprocessar nao gravou a interacao ou nao fechou o erro (interacoes=%)', v_n;
  END IF;

  -- (4) caminho da edge eventos-inbox: eventos_receber com os 6 nomes
  v_novo := public.eventos_receber(
    p_evento_id => v_ev_edge, p_tipo => 'ligacao.registrada', p_origem => 'hello', p_ocorrido_em => now(),
    p_ids => jsonb_build_object('hello_call_session_id', gen_random_uuid()::text, 'origem_registro_id', v_cli::text),
    p_dados => jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'champions', 'status', 'abandoned'));
  SELECT count(*) INTO v_n FROM public.client_interactions WHERE client_id = v_cli AND type = 'call';
  SELECT processado_em INTO v_proc FROM public.evento_inbox WHERE evento_id = v_ev_edge;
  IF NOT v_novo OR v_n <> 2 OR v_proc IS NULL THEN
    RAISE EXCEPTION 'FALHA (4): eventos_receber nao processou a ligacao (novo=%, interacoes=%)', v_novo, v_n;
  END IF;

  RAISE NOTICE 'ok: ligacao_hello_historico';
END
$t$;

ROLLBACK;
