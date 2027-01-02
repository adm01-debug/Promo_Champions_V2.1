-- SO EM BANCO DESCARTAVEL (cria pedido de teste). Nao entra no run-sql-tests.sh.
-- E376: marca "faturar parcial", decidir sem pedido, pendente sem aviso, visitante e saldo no limite.
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/envio_parcial_faturar_parcial.sql
BEGIN;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e3760000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM; END IF;
    RAISE NOTICE 'recusou: %', SQLERRM;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria recusar com %: %', p_trecho, p_sql;
END $$;
-- chamada do vendedor: item 1 ou 2, quantidade, marca ('' = nem informa)
CREATE FUNCTION pg_temp.pedir(p_item int, p_qtd int, p_marca text) RETURNS text LANGUAGE sql AS $$
  SELECT format('SELECT public.pedido_envio_parcial_solicitar(%L, %L::jsonb, %L%s)', pg_temp.u(5),
    jsonb_build_array(jsonb_build_object('item_id', pg_temp.u(5 + p_item), 'quantidade', p_qtd)), 'cliente tem evento',
    CASE WHEN p_marca = '' THEN '' ELSE ', ' || p_marca END) $$;
CREATE FUNCTION pg_temp.nada_gravado() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.pedido_envio_parcial WHERE order_id = pg_temp.u(5))
     OR EXISTS (SELECT 1 FROM public.notifications WHERE type = 'envio_parcial' AND metadata->>'order_id' = pg_temp.u(5)::text)
     OR EXISTS (SELECT 1 FROM public.outbox WHERE tipo = 'pedido.decisao_tomada' AND ids->>'champions_pedido_id' = pg_temp.u(5)::text) THEN
    RAISE EXCEPTION 'recusa deixou registro, aviso ou evento';
  END IF;
END $$;

SELECT pg_temp.entra(NULL);
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'marca' || n || '@teste.local' FROM generate_series(1, 2) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(2), 'coordenador_comercial');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES (pg_temp.u(1), 'Vendedor marca', pg_temp.u(1));
INSERT INTO public.orders (id, order_number, status, salesperson_id, total) VALUES (pg_temp.u(5), 'MARCA-1', 'pending', pg_temp.u(1), 1000);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES
  (pg_temp.u(6), pg_temp.u(5), 'Caneta', 100, 5), (pg_temp.u(7), pg_temp.u(5), 'Copo', 50, 10);
UPDATE public.orders SET status = 'confirmed' WHERE id = pg_temp.u(5);

-- 1. sem a marca (nao informada, false, null): recusa e nada fica gravado
SELECT pg_temp.entra(pg_temp.u(1));
SET LOCAL ROLE authenticated;
SELECT pg_temp.recusa(pg_temp.pedir(1, 60, m), 'SEM_MARCA_FATURAR_PARCIAL') FROM unnest(ARRAY['', 'false', 'null']) m;
RESET ROLE;
SELECT pg_temp.nada_gravado();

-- 2. sem pedido do vendedor nao ha o que autorizar
SELECT pg_temp.entra(pg_temp.u(2));
SET LOCAL ROLE authenticated;
SELECT pg_temp.recusa(format('SELECT public.pedido_envio_parcial_decidir(%L, true)', pg_temp.u(9)), 'JA_DECIDIDO');
RESET ROLE;
SELECT pg_temp.nada_gravado();

-- 3. visitante nao pede
SELECT pg_temp.entra(NULL);
SET LOCAL ROLE anon;
SELECT pg_temp.recusa($$SELECT public.pedido_envio_parcial_solicitar(gen_random_uuid(), '[]'::jsonb, 'visitante', true)$$, 'permission denied');
RESET ROLE;

-- 4. com a marca: quantidade igual ao saldo do item passa; pendente nao libera nem avisa a Logistica
SELECT pg_temp.entra(pg_temp.u(1));
SET LOCAL ROLE authenticated;
SELECT public.pedido_envio_parcial_solicitar(pg_temp.u(5),
  jsonb_build_array(jsonb_build_object('item_id', pg_temp.u(6), 'quantidade', 100)), 'cliente tem evento', true);
RESET ROLE;
DO $$ BEGIN
  IF (SELECT status = 'pendente' AND faturar_parcial FROM public.pedido_envio_parcial WHERE order_id = pg_temp.u(5)) IS NOT TRUE THEN
    RAISE EXCEPTION 'pedido com a marca nao ficou pendente e marcado'; END IF;
  IF EXISTS (SELECT 1 FROM public.outbox WHERE tipo = 'pedido.decisao_tomada' AND ids->>'champions_pedido_id' = pg_temp.u(5)::text) THEN
    RAISE EXCEPTION 'pendente avisou a Logistica'; END IF;
END $$;

-- 5. autorizado o item inteiro, o saldo dele fica zero e qualquer quantidade a mais e recusada
SELECT pg_temp.entra(pg_temp.u(2));
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial WHERE order_id = pg_temp.u(5)), true);
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.recusa(pg_temp.pedir(1, 1, 'true'), 'QUANTIDADE_MAIOR_QUE_O_SALDO');

-- 6. pendente antigo, gravado sem a marca, nao e autorizado
SELECT pg_temp.entra(NULL);
INSERT INTO public.pedido_envio_parcial (id, order_id, itens, motivo, solicitado_por) VALUES
  (pg_temp.u(8), pg_temp.u(5), jsonb_build_array(jsonb_build_object('item_id', pg_temp.u(7), 'quantidade', 1)), 'antes da marca', pg_temp.u(1));
SELECT pg_temp.entra(pg_temp.u(2));
SELECT pg_temp.recusa(format('SELECT public.pedido_envio_parcial_decidir(%L, true)', pg_temp.u(8)), 'pedido_envio_parcial_autorizado_com_marca');

-- 7. com o destino ligado (so nesta transacao), a Logistica recebe a autorizacao e, no cancelamento, o aviso
SELECT pg_temp.entra(NULL);
SELECT public.eventos_destino_ativar('loggi', true);
DELETE FROM public.pedido_envio_parcial WHERE id = pg_temp.u(8);
INSERT INTO public.orders (id, order_number, status, salesperson_id, total) VALUES (pg_temp.u(3), 'MARCA-2', 'pending', pg_temp.u(1), 1000);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES (pg_temp.u(4), pg_temp.u(3), 'Caneca', 100, 5);
UPDATE public.orders SET status = 'confirmed' WHERE id = pg_temp.u(3);
SELECT pg_temp.entra(pg_temp.u(1));
SELECT public.pedido_envio_parcial_solicitar(pg_temp.u(3),
  jsonb_build_array(jsonb_build_object('item_id', pg_temp.u(4), 'quantidade', 60)), 'cliente tem evento', true);
SELECT pg_temp.entra(pg_temp.u(2));
SELECT public.pedido_envio_parcial_decidir((SELECT id FROM public.pedido_envio_parcial WHERE order_id = pg_temp.u(3)), true);
SELECT pg_temp.entra(NULL);
UPDATE public.orders SET status = 'pending' WHERE id = pg_temp.u(3);  -- so nesse estado o vendedor cancela na hora
SELECT pg_temp.entra(pg_temp.u(1));
SELECT public.pedido_cancelamento_solicitar(pg_temp.u(3), 'cliente desistiu', 'pode cancelar, por favor');
DO $$ DECLARE v text; BEGIN
  SELECT string_agg(o.tipo, ',' ORDER BY o.tipo) INTO v
    FROM public.outbox o JOIN public.outbox_entregas e ON e.evento_id = o.evento_id AND e.destino = 'loggi'
   WHERE o.ids->>'champions_pedido_id' = pg_temp.u(3)::text;
  IF v IS DISTINCT FROM 'pedido.cancelado,pedido.decisao_tomada' THEN RAISE EXCEPTION 'Logistica recebeu: %', v; END IF;
  RAISE NOTICE 'entregas para a Logistica: %', v;
END $$;

SELECT 'envio_parcial_faturar_parcial: OK' AS result;
ROLLBACK;
