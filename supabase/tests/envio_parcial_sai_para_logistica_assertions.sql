-- 20270370000000: envio parcial autorizado sai para a Logistica; recusa e pedido de teste nao; frete nao e peca.
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, o_que text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', o_que; END IF; END $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria recusar com %: %', p_trecho, p_sql;
END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9700000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.i(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d9700000-0000-4000-8000-0000000001' || lpad(n::text, 2, '0'))::uuid $$;
CREATE FUNCTION pg_temp.entra(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true) $$;
-- pede como o vendedor 1 e devolve o id; decide como o coordenador
CREATE FUNCTION pg_temp.pede(p_pedido int, p_itens text) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE v uuid;
BEGIN
  PERFORM pg_temp.entra(pg_temp.u(1));
  v := public.pedido_envio_parcial_solicitar(pg_temp.u(p_pedido), (SELECT jsonb_agg(jsonb_build_object('item_id', pg_temp.i(split_part(x, ':', 1)::int), 'quantidade', split_part(x, ':', 2)::int)) FROM unnest(string_to_array(p_itens, ',')) x), 'cliente tem evento', true);
  PERFORM pg_temp.entra(pg_temp.u(2));
  RETURN v;
END $$;
CREATE FUNCTION pg_temp.saiu(p_id uuid) RETURNS SETOF public.outbox LANGUAGE sql AS $$ SELECT * FROM public.outbox WHERE tipo = 'pedido.decisao_tomada' AND ids->>'champions_decisao_id' = p_id::text $$;

SELECT pg_temp.entra(NULL);
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'parcial' || n || '@teste.local' FROM generate_series(1, 2) n;
UPDATE auth.users SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}') || '{"dp_colaborador_id": "D970"}' WHERE id = pg_temp.u(1);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(2), 'coordenador_comercial');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES (pg_temp.u(1), 'Vendedor parcial', pg_temp.u(1));
-- pedido 5 de verdade; 6 so com uma linha de peca e o frete; 7 de teste
INSERT INTO public.orders (id, order_number, status, salesperson_id, total) SELECT pg_temp.u(n), 'PARCIAL-' || n, 'pending', pg_temp.u(1), 1000 FROM generate_series(5, 7) n;
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  (pg_temp.i(51), pg_temp.u(5), 'Caneta', 100, 5, false), (pg_temp.i(52), pg_temp.u(5), 'Copo', 50, 10, false), (pg_temp.i(53), pg_temp.u(5), 'Frete', 1, 30, true),
  (pg_temp.i(61), pg_temp.u(6), 'Caneta', 100, 5, false), (pg_temp.i(62), pg_temp.u(6), 'Frete', 1, 30, true),
  (pg_temp.i(71), pg_temp.u(7), 'Caneta', 100, 5, false);
UPDATE public.orders SET status = 'confirmed' WHERE id IN (pg_temp.u(5), pg_temp.u(6), pg_temp.u(7));
UPDATE public.orders SET eh_teste = true WHERE id = pg_temp.u(7);

-- 1. destino declarado e desligado
SELECT pg_temp.exige((SELECT NOT ativo AND tipos = ARRAY['pedido.decisao_tomada', 'pedido.cancelado'] AND segredo_env = 'PROMO_EVENTOS_LOGGI' FROM public.evento_destinos WHERE nome = 'loggi'), 'Loggi declarado e desligado');

-- 2. autorizado: um aviso, no formato do contrato, com os itens
CREATE TEMP TABLE pedidos (n int, id uuid);
INSERT INTO pedidos SELECT 1, pg_temp.pede(5, '51:60,52:10');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1))), 'pedir nao avisa a Logistica');
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM pedidos WHERE n = 1), true);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1))), 'um aviso');
SELECT pg_temp.exige((SELECT dados - 'tomada_em' - 'decisoes' = jsonb_build_object('pedido_numero', 'PARCIAL-5', 'assunto', 'envio_parcial', 'decisao', 'aprovada',
    'itens', jsonb_build_array(jsonb_build_object('champions_item_id', pg_temp.i(51), 'quantidade', 60), jsonb_build_object('champions_item_id', pg_temp.i(52), 'quantidade', 10)))
   AND ids = jsonb_build_object('champions_pedido_id', pg_temp.u(5), 'champions_decisao_id', (SELECT id FROM pedidos WHERE n = 1), 'dp_colaborador_id', 'D970')
   AND dados->'decisoes'->0->>'area' = 'comercial' AND (dados->'decisoes'->0->>'aprovou')::boolean AND dados->'decisoes'->0->>'decidida_em' = dados->>'tomada_em' AND (dados->>'tomada_em')::timestamptz <= clock_timestamp()
   AND origem = 'promo_champions' AND versao = 1 AND chave_unica = 'pedido:' || pg_temp.u(5) || ':decisao:' || (SELECT id FROM pedidos WHERE n = 1) || ':tomada'
  FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1))), 'conteudo: ' || (SELECT dados::text || ids::text FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1))));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.outbox_entregas e JOIN public.evento_destinos d ON d.nome = e.destino WHERE NOT d.ativo AND e.evento_id IN (SELECT evento_id FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1)))), 'desligado nao recebe');
SELECT pg_temp.recusa($$SELECT public.pedido_envio_parcial_decidir((SELECT id FROM pedidos WHERE n = 1), true)$$, 'JA_DECIDIDO');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 1))), 'decidir de novo nao repete');

-- 3. a segunda autorizacao do mesmo pedido e outro aviso, so com o que ela libera; recusa nao sai
INSERT INTO pedidos SELECT 2, pg_temp.pede(5, '51:40');
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM pedidos WHERE n = 2), true);
SELECT pg_temp.exige((SELECT jsonb_array_length(dados->'itens') = 1 AND (dados->'itens'->0->>'quantidade')::int = 40 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 2))), 'segunda remessa');
INSERT INTO pedidos SELECT 3, pg_temp.pede(5, '52:5');
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM pedidos WHERE n = 3), false, 'manda tudo junto');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 3))) AND (SELECT status = 'recusado' FROM public.pedido_envio_parcial WHERE id = (SELECT id FROM pedidos WHERE n = 3)), 'recusa fica aqui');

-- 4. frete nao e peca: nem entra na lista, nem faz o pedido inteiro parecer parcial
SELECT pg_temp.recusa($$SELECT pg_temp.pede(5, '53:1')$$, 'ITENS_INVALIDOS');
SELECT pg_temp.recusa($$SELECT pg_temp.pede(6, '61:100')$$, 'NAO_E_PARCIAL');
SELECT pg_temp.recusa($$SELECT pg_temp.pede(5, '52:40')$$, 'NAO_E_PARCIAL');

-- 5. pedido de teste: a autorizacao vale na tela e nao sai
INSERT INTO pedidos SELECT 4, pg_temp.pede(7, '71:10');
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM pedidos WHERE n = 4), true);
SELECT pg_temp.exige((SELECT status = 'autorizado' FROM public.pedido_envio_parcial WHERE id = (SELECT id FROM pedidos WHERE n = 4)) AND NOT EXISTS (SELECT 1 FROM pg_temp.saiu((SELECT id FROM pedidos WHERE n = 4))), 'pedido de teste nao sai');

-- 6. ninguem logado chama a conferencia, e visitante nao decide
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'private.pedido_envio_parcial_conferir(uuid, jsonb)', 'EXECUTE') AND NOT has_function_privilege('anon', 'public.pedido_envio_parcial_decidir(uuid, boolean, text)', 'EXECUTE'), 'permissoes');
SELECT 'envio_parcial_sai_para_logistica: OK' AS result;
ROLLBACK;
