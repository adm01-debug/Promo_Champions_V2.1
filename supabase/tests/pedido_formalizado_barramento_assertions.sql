-- pre-migration: SELECT (to_regprocedure('private.pedido_formalizado_montar(uuid)') IS NOT NULL)::int
-- Asserções das migrations 20270221000000, 20270343000000 e 20270344000000 (pedido completo).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/pedido_formalizado_barramento_assertions.sql
--
-- Cenários: (1) o pedido herda do orçamento o vínculo do Singu, os dados do pedido e os do item; (2) completo e
-- formalizado, sai pedido.formalizado v2 uma vez, com itens, entrega, prazo e vendedor, sem o frete como item;
-- (3) avançar de etapa não repete; (4) faltando dado, não sai: fica registrado e avisa a lista de faltas; a
-- rotina publica quando o dado chega; (5) orçamento do Gifts, que já nasce com venda, é confirmado na conversão
-- sem duplicar a venda; (6) só o vendedor do pedido e a gestão leem e completam; (7) funções fechadas.
BEGIN;
-- A publicação roda no fim da transação; aqui, no fim de cada comando.
SET CONSTRAINTS public.trg_publica_pedido_formalizado IMMEDIATE;

CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria recusar: %', p_sql;
END $$;
CREATE FUNCTION pg_temp.fatos(p_tipo text, p_pedido uuid) RETURNS SETOF public.outbox LANGUAGE sql AS $$
  SELECT * FROM public.outbox WHERE tipo = p_tipo AND ids->>'champions_pedido_id' = p_pedido::text $$;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-0000000000e1', 'vend.e270@teste.local'), ('a0000000-0000-4000-8000-0000000000e2', 'outro.e270@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id, is_active) VALUES
  ('b0000000-0000-4000-8000-0000000000e1', 'Vendedor E270', 'a0000000-0000-4000-8000-0000000000e1', true),
  ('b0000000-0000-4000-8000-0000000000e2', 'Outro E270', 'a0000000-0000-4000-8000-0000000000e2', true);
INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
VALUES ('b0000000-0000-4000-8000-0000000000e1', 'dp-e270', gen_random_uuid(), now());
INSERT INTO public.clients (id, name) VALUES ('c1000000-0000-4000-8000-0000000000e1', 'Prova E270');

INSERT INTO public.quotes (id, client_name, title, status, client_id, created_by, external_quote_id, total_value,
                           singu_empresa_id, singu_contato_id, items, dados_pedido)
SELECT ('d1000000-0000-4000-8000-0000000000e' || n)::uuid, 'Prova E270', 't', 'draft', 'c1000000-0000-4000-8000-0000000000e1',
       'b0000000-0000-4000-8000-0000000000e1', 'GIFTS-E270-' || n, 4080, 'emp-singu-1', CASE WHEN n <> 2 THEN 'cont-singu-1' END,
       '[{"gifts_item_id":"e1000000-0000-4000-8000-000000000001","gifts_produto_id":"gp-1","gifts_variante_id":"var-1","product_name":"Caneca","quantity":100,"unit_price":40,"subtotal":4000,"tamanho":"G","ncm":"6912.00.00","fornecimento":"liso",
          "personalizations":[{"gifts_tecnica_id":"t-1","technique_name":"Silk","location_name":"Frente","colors_count":1,"personalized_quantity":100}]},
         {"product_name":"Frete","quantity":1,"unit_price":80,"subtotal":80,"gifts_tipo":"frete"}]'::jsonb,
       '{"tipo":"padrao","entregas":[{"logradouro":"Rua A","numero":"10","bairro":"Centro","cidade":"Sao Paulo","uf":"sp","cep":"01000-000"}],
         "cliente":{"razao_social":"Empresa Ltda","cnpj":"11.222.333/0001-81"},"pagamento":{"condicao":"28 dias"}}'::jsonb
  FROM generate_series(1, 3) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
SELECT q.id, i.nome, i.qtd, i.preco, i.qtd * i.preco
  FROM public.quotes q, (VALUES ('Caneca', 100, 40), ('Frete', 1, 80)) i(nome, qtd, preco) WHERE q.external_quote_id LIKE 'GIFTS-E270-%';
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email)
SELECT ('f1000000-0000-4000-8000-0000000000e' || right(external_quote_id, 1))::uuid, id, 'fuxico', 'compras@cliente.example'
  FROM public.quotes WHERE external_quote_id LIKE 'GIFTS-E270-%';
-- a sincronizacao do Gifts liga o orcamento a venda do funil
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id)
VALUES ('c0000000-0000-4000-8000-0000000000e3', 'Prova E270', 'Caneca', 4080, 'proposal', 'b0000000-0000-4000-8000-0000000000e1');
UPDATE public.quotes SET sale_id = 'c0000000-0000-4000-8000-0000000000e3' WHERE external_quote_id = 'GIFTS-E270-3';
-- a aprovacao cria o pedido pendente, com os itens
UPDATE public.quotes q SET status = 'approved',
       approval_evidence_id = ('f1000000-0000-4000-8000-0000000000e' || right(external_quote_id, 1))::uuid
 WHERE external_quote_id LIKE 'GIFTS-E270-%';
CREATE TEMP TABLE ped AS
SELECT right(q.external_quote_id, 1)::int AS n, o.id FROM public.orders o JOIN public.quotes q ON q.id = o.quote_id
 WHERE q.external_quote_id LIKE 'GIFTS-E270-%';
UPDATE public.orders SET prazo_prometido = '2027-02-05' WHERE id IN (SELECT id FROM ped WHERE n <> 2);
-- sem data do evento o pedido so formaliza com a marca (DD-20; a regra em si esta em data_do_evento_no_pedido_assertions.sql)
UPDATE public.orders SET sem_evento = true WHERE id IN (SELECT id FROM ped);

-- (1) heranca
SELECT pg_temp.exige((SELECT o.singu_empresa_id = 'emp-singu-1' AND o.singu_contato_id = 'cont-singu-1' AND o.tipo_pedido = 'padrao'
    AND o.cliente_cnpj = '11222333000181' AND o.entregas->0->>'cep' = '01000000' AND o.entregas->0->>'uf' = 'SP'
    AND o.condicao_pagamento = '28 dias' FROM public.orders o JOIN ped USING (id) WHERE n = 1), 'pedido herda os dados do orcamento');
SELECT pg_temp.exige((SELECT i.gifts_produto_id = 'gp-1' AND i.gifts_variante_id = 'var-1' AND i.tamanho = 'G' AND i.ncm = '69120000'
    AND i.fornecimento = 'liso' AND NOT i.eh_frete FROM public.order_items i JOIN ped ON ped.id = i.order_id
   WHERE n = 1 AND i.product_name = 'Caneca'), 'item herda os dados do Gifts');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM ped, pg_temp.fatos('pedido.formalizado', ped.id)), 'pendente nao publica');

-- (2) formaliza
UPDATE public.orders SET status = 'confirmed' WHERE id = (SELECT id FROM ped WHERE n = 1);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM ped, pg_temp.fatos('pedido.formalizado', ped.id) WHERE n = 1), 'publica uma vez');
SELECT pg_temp.exige((SELECT f.versao = 2
    AND f.ids @> '{"singu_empresa_id":"emp-singu-1","singu_contato_id":"cont-singu-1","dp_colaborador_id":"dp-e270","gifts_orcamento_id":"GIFTS-E270-1"}'
    AND f.dados @> '{"meio":"email_resposta","tipo":"padrao","valor_total":4080,"valor_frete":80,"cliente":{"razao_social":"Empresa Ltda","cnpj":"11222333000181"},"prazo":{"entrega_prometida_ate":"2027-02-05","prioridade":"normal"},"pagamento":{"condicao":"28 dias"}}'
    AND jsonb_array_length(f.dados->'itens') = 1 AND f.dados->'itens'->0 @> '{"gifts_produto_id":"gp-1","fornecimento":"liso","quantidade":100,"personalizacoes":[{"tecnica":"Silk","local":"Frente","cores":1}]}'
    AND NOT f.dados ? 'valor_desconto' AND f.dados::text NOT LIKE '%Prova E270%'
    FROM ped, pg_temp.fatos('pedido.formalizado', ped.id) f WHERE n = 1), 'conteudo da v2, sem frete como item e sem nome de contato');

-- (3) andar de etapa nao repete
UPDATE public.orders SET status = 'preparing' WHERE id = (SELECT id FROM ped WHERE n = 1);
UPDATE public.orders SET status = 'shipped' WHERE id = (SELECT id FROM ped WHERE n = 1);
SELECT private.pedido_formalizado_tentar_pendentes();
SELECT pg_temp.exige((SELECT count(*) = 1 FROM ped, pg_temp.fatos('pedido.formalizado', ped.id) WHERE n = 1), 'nao repete');

-- (4) falta contato do Singu e prazo
UPDATE public.orders SET status = 'confirmed' WHERE id = (SELECT id FROM ped WHERE n = 2);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM ped, pg_temp.fatos('pedido.formalizado', ped.id) WHERE n = 2), 'incompleto nao sai');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM ped JOIN public.evento_publicacao_falha f ON f.chave_negocio = 'pedido:' || ped.id || ':formalizado'
    WHERE n = 2 AND f.motivo = 'dados_incompletos: contato, prazo' AND f.versao = 2 AND f.republicado_em IS NULL), 'fica registrado');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(f.dados->'faltas' = '["contato","prazo"]') FROM ped, pg_temp.fatos('pedido.dados_incompletos', ped.id) f WHERE n = 2), 'avisa a lista');
SELECT pg_temp.exige(private.pedido_formalizado_tentar_pendentes() = 0, 'ainda falta');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM ped, pg_temp.fatos('pedido.dados_incompletos', ped.id) WHERE n = 2), 'mesmas faltas, um aviso so');
UPDATE public.orders SET prazo_prometido = '2027-02-05', singu_contato_id = 'cont-singu-1' WHERE id = (SELECT id FROM ped WHERE n = 2);
SELECT pg_temp.exige(private.pedido_formalizado_tentar_pendentes() = 1, 'a rotina publica quando completa');
SELECT pg_temp.exige((SELECT f.republicado_em IS NOT NULL FROM ped JOIN public.evento_publicacao_falha f ON f.chave_negocio = 'pedido:' || ped.id || ':formalizado'
    WHERE n = 2 AND f.motivo LIKE 'dados_incompletos%'), 'pendencia fechada');

-- (5) orcamento do Gifts: a conversao confirma o pedido e aproveita a venda
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000e1');
SELECT pg_temp.exige((public.fn_convert_quote_to_sale('d1000000-0000-4000-8000-0000000000e3')->>'sale_id') = 'c0000000-0000-4000-8000-0000000000e3', 'mesma venda');
SELECT pg_temp.exige((public.fn_convert_quote_to_sale('d1000000-0000-4000-8000-0000000000e3')->>'idempotent')::boolean, 'segunda vez nao faz nada');
SELECT pg_temp.exige((SELECT o.status = 'confirmed' FROM public.orders o JOIN ped USING (id) WHERE n = 3), 'pedido confirmado');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.sales WHERE client_name = 'Prova E270'), 'venda nao duplica');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM ped, pg_temp.fatos('pedido.formalizado', ped.id) WHERE n = 3), 'pedido do Gifts sai');

-- (6) quem le e completa
SELECT pg_temp.exige(public.pedido_setores_ler((SELECT id FROM ped WHERE n = 3))->>'enviado_em' IS NOT NULL, 'vendedor le');
SELECT pg_temp.recusa(format('SELECT public.pedido_setores_gravar(%L, %L)', (SELECT id FROM ped WHERE n = 3), '{"tipo":"amostra"}'), 'PEDIDO_JA_ENVIADO');
SELECT pg_temp.logar('a0000000-0000-4000-8000-0000000000e2');
SELECT pg_temp.recusa(format('SELECT public.pedido_setores_ler(%L)', (SELECT id FROM ped WHERE n = 3)), 'PEDIDO_NAO_ENCONTRADO');
SELECT pg_temp.recusa(format('SELECT public.pedido_setores_gravar(%L, %L)', (SELECT id FROM ped WHERE n = 3), '{}'), 'PEDIDO_NAO_ENCONTRADO');

-- item criado por quem esta logado nao escolhe produto do Gifts nem se passa por frete
INSERT INTO public.orders (id, order_number, status, total, salesperson_id) VALUES ('d1000000-0000-4000-8000-0000000000f9', 'E270-AVULSO', 'pending', 1, 'b0000000-0000-4000-8000-0000000000e2');
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, gifts_produto_id, eh_frete) VALUES ('d1000000-0000-4000-8000-0000000000f9', 'Avulso', 1, 1, 'qualquer', true);
SELECT pg_temp.exige((SELECT gifts_produto_id IS NULL AND NOT eh_frete FROM public.order_items WHERE order_id = 'd1000000-0000-4000-8000-0000000000f9'), 'produto e frete vem do orcamento');

-- duas cores do mesmo produto, mesma quantidade e preco: cada item fica com a sua, com ou sem a linha em quote_items
INSERT INTO public.quotes (id, client_name, title, status, created_by, external_quote_id, total_value, singu_empresa_id, singu_contato_id, items, dados_pedido)
SELECT ('d1000000-0000-4000-8000-0000000000b' || n)::uuid, 'Prova E270', 't', 'draft', 'b0000000-0000-4000-8000-0000000000e1', 'CORES-E270-' || n, 4000, 'emp-singu-1', 'cont-singu-1',
       jsonb_build_array(jsonb_build_object('gifts_item_id', 'e1000000-0000-4000-8000-0000000000a1', 'gifts_produto_id', 'gp-1', 'gifts_variante_id', 'azul', 'product_name', 'Copo', 'quantity', 100, 'unit_price', 20, 'subtotal', 2000, 'color_name', 'Azul', 'fornecimento', 'liso'),
                         jsonb_build_object('gifts_item_id', 'e1000000-0000-4000-8000-0000000000a2', 'gifts_produto_id', 'gp-1', 'gifts_variante_id', 'preto', 'product_name', 'Copo', 'quantity', 100, 'unit_price', 20, 'subtotal', 2000, 'color_name', 'Preto', 'fornecimento', 'liso')),
       (SELECT dados_pedido FROM public.quotes WHERE external_quote_id = 'GIFTS-E270-1')
  FROM generate_series(1, 3) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price, gifts_item_id, color_name)
SELECT ('d1000000-0000-4000-8000-0000000000b' || n)::uuid, 'Copo', 100, 20, 2000,
       CASE WHEN n = 1 THEN ('e1000000-0000-4000-8000-0000000000a' || c)::uuid END, CASE WHEN n = 1 THEN CASE c WHEN 1 THEN 'Azul' ELSE 'Preto' END END
  FROM generate_series(1, 3) n, generate_series(1, 2) c WHERE n < 3 OR c = 1;  -- no 3 uma das linhas sumiu
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email)
SELECT ('f1000000-0000-4000-8000-0000000000b' || n)::uuid, ('d1000000-0000-4000-8000-0000000000b' || n)::uuid, 'fuxico', 'compras@cliente.example' FROM generate_series(1, 3) n;
UPDATE public.quotes SET status = 'approved', approval_evidence_id = ('f1000000-0000-4000-8000-0000000000b' || right(external_quote_id, 1))::uuid WHERE external_quote_id LIKE 'CORES-E270-%';
SELECT pg_temp.exige((SELECT string_agg(i.gifts_variante_id || '/' || i.color_name, ',' ORDER BY i.gifts_variante_id) = 'azul/Azul,preto/Preto'
    FROM public.order_items i JOIN public.orders o ON o.id = i.order_id WHERE o.quote_id = ('d1000000-0000-4000-8000-0000000000b' || n)::uuid), 'duas cores, caso ' || n) FROM generate_series(1, 2) n;
SELECT pg_temp.exige((SELECT i.gifts_item_id IS NULL AND i.gifts_produto_id IS NULL FROM public.order_items i JOIN public.orders o ON o.id = i.order_id
    WHERE o.quote_id = 'd1000000-0000-4000-8000-0000000000b3'), 'falta uma linha: nao escolhe a cor');
SELECT pg_temp.exige((SELECT private.pedido_formalizado_montar(id)->'faltas' @> '["item_sem_produto","total_nao_confere"]' FROM public.orders WHERE quote_id = 'd1000000-0000-4000-8000-0000000000b3'), 'itens que nao somam o total sao falta');
SELECT pg_temp.exige((SELECT NOT private.pedido_formalizado_montar(id)->'faltas' ? 'total_nao_confere' FROM public.orders WHERE quote_id = 'd1000000-0000-4000-8000-0000000000b1'), 'soma certa nao e falta');

-- (7) funcoes fechadas
SELECT pg_temp.exige(NOT bool_or(has_function_privilege(r, f, 'execute')), 'funcao interna executavel por usuario')
  FROM unnest(ARRAY['anon', 'authenticated']) r,
       unnest(ARRAY['public.tg_publica_pedido_formalizado()', 'public.eventos_publicar(text,text,jsonb,jsonb,text,integer)',
                    'private.pedido_formalizado_montar(uuid)', 'private.pedido_formalizado_publicar(uuid)',
                    'private.pedido_formalizado_tentar_pendentes(integer)']) f;
SELECT pg_temp.exige(NOT has_function_privilege('anon', 'public.pedido_setores_ler(uuid)', 'execute')
                 AND NOT has_function_privilege('anon', 'public.pedido_setores_gravar(uuid, jsonb)', 'execute'), 'anonimo nao executa');

SELECT 'pedido_formalizado_barramento: OK' AS result;
ROLLBACK;
