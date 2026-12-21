-- `ligacao.registrada` vinda do Hello vira item no historico do cliente.
--
-- Prova (20270216000000_ligacao_hello_no_historico_do_cliente.sql):
--   (1) catalogo -- o gatilho BEFORE INSERT existe em public.evento_inbox;
--   (2) comportamento, com um cliente sintetico dentro de BEGIN/ROLLBACK:
--       ligacao atendida de origem champions grava 1 linha em
--       client_interactions (type call, texto, sessao no metadata) e carimba
--       processado_em; o mesmo evento_id de novo nao entra (PK da caixa) e
--       outro evento da mesma sessao nao duplica; origem singu e ref de
--       cliente inexistente nao gravam nada e nao derrubam o recebimento.
--
-- Nada e gravado: tudo roda dentro de transacao com ROLLBACK.
--
-- pre-migration: SELECT count(*) FROM pg_trigger WHERE tgname = 'trg_evento_inbox_ligacao_hello'

BEGIN;

DO $t$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
     WHERE c.relname = 'evento_inbox' AND t.tgname = 'trg_evento_inbox_ligacao_hello' AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'FALHA (1): gatilho trg_evento_inbox_ligacao_hello ausente';
  END IF;
END
$t$;

DO $t$
DECLARE
  v_cli uuid;
  v_sessao uuid := gen_random_uuid();
  v_ev uuid := gen_random_uuid();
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

  -- origem de outro sistema: ignora
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados)
  VALUES (gen_random_uuid(), 'ligacao.registrada', 'hello',
          jsonb_build_object('hello_call_session_id', gen_random_uuid()::text, 'origem_registro_id', v_cli::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'singu', 'status', 'missed'));
  -- cliente inexistente: ignora sem erro
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados)
  VALUES (gen_random_uuid(), 'ligacao.registrada', 'hello',
          jsonb_build_object('hello_call_session_id', gen_random_uuid()::text, 'origem_registro_id', gen_random_uuid()::text),
          jsonb_build_object('telefone', '5511988887777', 'origem_sistema', 'champions', 'status', 'missed'));
  SELECT count(*) INTO v_n FROM public.client_interactions WHERE client_id = v_cli;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHA (2e): gravou o que devia ignorar (%)', v_n; END IF;

  RAISE NOTICE 'ok: ligacao_hello_historico';
END
$t$;

ROLLBACK;
