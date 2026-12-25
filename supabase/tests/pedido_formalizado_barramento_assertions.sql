-- pre-migration: SELECT count(*) FROM pg_trigger t JOIN information_schema.columns c ON c.table_schema = 'public' AND c.table_name = 'quotes' AND c.column_name = 'singu_contato_id' WHERE t.tgname = 'trg_publica_pedido_formalizado' AND NOT t.tgisinternal
-- Asserções da migration 20270221000000 (pedido formalizado avisa o Singu).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres:17.6.1.171 + supabase/schema.sql + migrations 20270218000000 e esta).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/pedido_formalizado_barramento_assertions.sql
--
-- Cenários: (1) pedido herda empresa e contato do Singu do orçamento e marca o cliente;
-- (2) entrar em `confirmed` publica pedido.formalizado com ids e dados do contrato;
-- (3) avançar de etapa e repetir o status não publicam de novo; (4) sem contato do Singu ou sem
-- prova do aceite: não publica e registra o motivo; (5) destino inativo: registra sem_destino COM o
-- fato (dados e ids) e o fato FICA na outbox, sem entrega (kit 0.20.7 +
-- private.champions_fato_publicar, 20270299000000); (6) usuário logado não executa as funções.
BEGIN;

DO $t$
DECLARE
  v_cli uuid; v_q1 uuid := gen_random_uuid(); v_q2 uuid := gen_random_uuid(); v_q3 uuid := gen_random_uuid();
  v_ev uuid; v_p1 uuid; v_p2 uuid; v_p3 uuid; v_p4 uuid;
  r record; n integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'singu' AND NOT ativo
                   AND segredo_env = 'PROMO_EVENTOS_SINGU' AND tipos = ARRAY['pedido.formalizado']) THEN
    RAISE EXCEPTION 'destino singu deveria nascer cadastrado e inativo';
  END IF;

  INSERT INTO public.clients (name) VALUES ('Prova E102') RETURNING id INTO v_cli;
  INSERT INTO public.quotes (id, client_name, title, status, client_id, external_quote_id, singu_empresa_id, singu_contato_id) VALUES
    (v_q1, 'Prova E102', 'completo',     'sent', v_cli, 'GIFTS-ORC-1', 'emp-singu-1', 'cont-singu-1'),
    (v_q2, 'Prova E102', 'sem contato',  'sent', v_cli, 'GIFTS-ORC-2', 'emp-singu-1', NULL),
    (v_q3, 'Prova E102', 'sem prova',    'sent', v_cli, 'GIFTS-ORC-3', 'emp-singu-1', 'cont-singu-1');
  -- manual_upload exige o arquivo, na pasta do orçamento (quote_approval_evidence_arquivo_check e _path_check)
  INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email, storage_path, file_sha256)
  VALUES (v_q1, 'manual_upload', 'compras@cliente.example', v_q1::text || '/aceite.eml', repeat('0', 64)) RETURNING id INTO v_ev;
  UPDATE public.quotes SET approval_evidence_id = v_ev WHERE id = v_q1;
  INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email)
  VALUES (v_q2, 'fuxico', 'compras@cliente.example') RETURNING id INTO v_ev;
  UPDATE public.quotes SET approval_evidence_id = v_ev WHERE id = v_q2;

  -- (5) destino inativo: o pedido grava, o evento fica registrado como sem destino
  INSERT INTO public.orders (order_number, status, total, quote_id, client_id)
  VALUES ('PED-E102-0', 'confirmed', 10, v_q1, v_cli) RETURNING id INTO v_p4;
  IF NOT EXISTS (SELECT 1 FROM public.evento_publicacao_falha
                  WHERE tipo = 'pedido.formalizado' AND motivo = 'sem_destino'
                    AND chave_negocio = 'pedido:' || v_p4 || ':formalizado') THEN
    RAISE EXCEPTION 'destino inativo deveria registrar sem_destino';
  END IF;
  -- Champions: sem destino ativo o fato não some, fica na outbox (sem entrega) e a tentativa guarda o fato
  IF to_regprocedure('private.champions_fato_publicar(text,text,jsonb,jsonb,text,integer)') IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.evento_publicacao_falha
                    WHERE tipo = 'pedido.formalizado' AND motivo = 'sem_destino'
                      AND chave_negocio = 'pedido:' || v_p4 || ':formalizado'
                      AND dados->>'numero' = 'PED-E102-0' AND ids->>'champions_pedido_id' = v_p4::text) THEN
      RAISE EXCEPTION 'tentativa sem destino deveria guardar o fato (dados e ids)';
    END IF;
    SELECT * INTO r FROM public.outbox WHERE tipo = 'pedido.formalizado' AND chave_unica = 'pedido:' || v_p4 || ':formalizado';
    IF NOT FOUND THEN RAISE EXCEPTION 'fato sem destino ativo deveria ficar na outbox'; END IF;
    IF EXISTS (SELECT 1 FROM public.outbox_entregas WHERE evento_id = r.evento_id) THEN
      RAISE EXCEPTION 'fato sem destino ativo não deveria ter entrega';
    END IF;
  END IF;
  UPDATE public.orders SET quote_id = NULL WHERE id = v_p4;  -- libera o orçamento (1 pedido por orçamento)

  UPDATE public.evento_destinos SET ativo = true WHERE nome = 'singu';

  -- (1) pedido nasce pendente e herda o vínculo
  INSERT INTO public.orders (order_number, status, total, quote_id, client_id)
  VALUES ('PED-E102-1', 'pending', 1234.50, v_q1, v_cli) RETURNING id INTO v_p1;
  SELECT * INTO r FROM public.orders WHERE id = v_p1;
  IF r.singu_empresa_id IS DISTINCT FROM 'emp-singu-1' OR r.singu_contato_id IS DISTINCT FROM 'cont-singu-1' THEN
    RAISE EXCEPTION 'pedido não herdou empresa/contato do Singu do orçamento';
  END IF;
  IF (SELECT singu_empresa_id FROM public.clients WHERE id = v_cli) IS DISTINCT FROM 'emp-singu-1' THEN
    RAISE EXCEPTION 'cliente não recebeu o id da empresa do Singu';
  END IF;
  IF EXISTS (SELECT 1 FROM public.outbox WHERE tipo = 'pedido.formalizado' AND ids->>'champions_pedido_id' = v_p1::text) THEN
    RAISE EXCEPTION 'pedido pendente não deveria publicar';
  END IF;

  -- (2) formaliza
  UPDATE public.orders SET status = 'confirmed' WHERE id = v_p1;
  SELECT * INTO r FROM public.outbox WHERE tipo = 'pedido.formalizado' AND ids->>'champions_pedido_id' = v_p1::text;
  IF NOT FOUND THEN RAISE EXCEPTION 'formalizar não publicou pedido.formalizado'; END IF;
  IF r.ids <> jsonb_build_object('champions_pedido_id', v_p1::text, 'singu_empresa_id', 'emp-singu-1', 'singu_contato_id', 'cont-singu-1') THEN
    RAISE EXCEPTION 'ids fora do contrato: %', r.ids;
  END IF;
  IF r.dados->>'numero' <> 'PED-E102-1' OR r.dados->>'meio' <> 'email_anexado' OR (r.dados->>'valor_total')::numeric <> 1234.50
     OR r.dados->>'gifts_orcamento_id' <> 'GIFTS-ORC-1'
     OR r.dados->>'formalizado_em' !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$' THEN
    RAISE EXCEPTION 'dados fora do contrato: %', r.dados;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.outbox_entregas WHERE evento_id = r.evento_id AND destino = 'singu') THEN
    RAISE EXCEPTION 'evento sem entrega para o destino singu';
  END IF;

  -- (3) avançar e repetir não publicam de novo
  UPDATE public.orders SET status = 'preparing' WHERE id = v_p1;
  UPDATE public.orders SET status = 'preparing' WHERE id = v_p1;
  UPDATE public.orders SET status = 'delivered' WHERE id = v_p1;
  SELECT count(*) INTO n FROM public.outbox WHERE tipo = 'pedido.formalizado' AND ids->>'champions_pedido_id' = v_p1::text;
  IF n <> 1 THEN RAISE EXCEPTION 'pedido.formalizado publicado % vezes (esperado 1)', n; END IF;

  -- (4a) sem contato do Singu
  INSERT INTO public.orders (order_number, status, total, quote_id, client_id)
  VALUES ('PED-E102-2', 'confirmed', 50, v_q2, v_cli) RETURNING id INTO v_p2;
  IF EXISTS (SELECT 1 FROM public.outbox WHERE tipo = 'pedido.formalizado' AND ids->>'champions_pedido_id' = v_p2::text)
     OR NOT EXISTS (SELECT 1 FROM public.evento_publicacao_falha
                     WHERE tipo = 'pedido.formalizado' AND motivo = 'sem_contato_do_singu'
                       AND chave_negocio = 'pedido:' || v_p2 || ':formalizado') THEN
    RAISE EXCEPTION 'pedido sem contato do Singu deveria ficar registrado, sem publicar';
  END IF;

  -- (4b) sem prova do aceite
  INSERT INTO public.orders (order_number, status, total, quote_id, client_id)
  VALUES ('PED-E102-3', 'confirmed', 60, v_q3, v_cli) RETURNING id INTO v_p3;
  IF EXISTS (SELECT 1 FROM public.outbox WHERE tipo = 'pedido.formalizado' AND ids->>'champions_pedido_id' = v_p3::text)
     OR NOT EXISTS (SELECT 1 FROM public.evento_publicacao_falha
                     WHERE tipo = 'pedido.formalizado' AND motivo = 'sem_prova_do_aceite'
                       AND chave_negocio = 'pedido:' || v_p3 || ':formalizado') THEN
    RAISE EXCEPTION 'pedido sem prova do aceite deveria ficar registrado, sem publicar';
  END IF;

  -- (6) funções fechadas para usuário
  IF has_function_privilege('authenticated', 'public.tg_publica_pedido_formalizado()', 'execute')
     OR has_function_privilege('anon', 'public.tg_orders_copia_vinculo_singu()', 'execute') THEN
    RAISE EXCEPTION 'função de gatilho executável por usuário';
  END IF;
  IF has_function_privilege('authenticated', 'public.eventos_publicar(text,text,jsonb,jsonb,text,integer)', 'execute')
     OR has_function_privilege('anon', 'public.eventos_publicar(text,text,jsonb,jsonb,text,integer)', 'execute') THEN
    RAISE EXCEPTION 'eventos_publicar executável por usuário';
  END IF;
END;
$t$;

SELECT 'pedido_formalizado_barramento: OK' AS result;
ROLLBACK;
