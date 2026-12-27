-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270341000000_regras_do_pedido_moeda_encerramento_e_cobranca.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/orcamento_em_reais_e_convertido.sql
\ir preparo_pedido_minimo.psql

INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, currency, exchange_rate) VALUES
  (pg_temp.q(1), 'C', 'em reais', 5000, 'draft', 'b0000000-0000-4000-8000-000000000001', 'BRL', 1),
  (pg_temp.q(2), 'C', 'em dolar, da integracao', 1000, 'draft', 'b0000000-0000-4000-8000-000000000001', 'USD', 5),
  (pg_temp.q(3), 'C', 'vira pedido', 5000, 'draft', 'b0000000-0000-4000-8000-000000000001', 'BRL', 1);
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
SELECT id, 'item', 1, total_value, total_value FROM public.quotes WHERE id IN (pg_temp.q(1), pg_temp.q(2), pg_temp.q(3));

-- quem esta logado grava em reais, em qualquer papel
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;
SELECT pg_temp.deve_falhar($$INSERT INTO public.quotes (client_name, title, total_value, created_by, currency, exchange_rate) VALUES ('C', 't', 1000, 'b0000000-0000-4000-8000-000000000001', 'USD', 5)$$, 'MOEDA_DA_INTEGRACAO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET currency = 'USD' WHERE id = pg_temp.q(1)$$, 'MOEDA_DA_INTEGRACAO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET exchange_rate = 5 WHERE id = pg_temp.q(1)$$, 'MOEDA_DA_INTEGRACAO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET currency = 'brl' WHERE id = pg_temp.q(1)$$, 'MOEDA_DA_INTEGRACAO');
INSERT INTO public.quotes (id, client_name, title, total_value, created_by, currency, exchange_rate)
VALUES (pg_temp.q(4), 'C', 'sem moeda', 5000, 'b0000000-0000-4000-8000-000000000001', NULL, NULL);
SELECT pg_temp.igual((SELECT currency || ' ' || exchange_rate::numeric(5,2) FROM public.quotes WHERE id = pg_temp.q(4)), 'BRL 1.00', 'nulo vira real');
-- a moeda que a integracao gravou continua, e o resto do orcamento segue editavel
UPDATE public.quotes SET currency = 'USD', exchange_rate = 5, notes = 'obs' WHERE id = pg_temp.q(2);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET exchange_rate = 6 WHERE id = pg_temp.q(2)$$, 'MOEDA_DA_INTEGRACAO');
SELECT pg_temp.logar(pg_temp.u(4));
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET currency = 'USD', exchange_rate = 5 WHERE id = pg_temp.q(1)$$, 'MOEDA_DA_INTEGRACAO');
RESET ROLE;
SELECT pg_temp.logar(NULL);
UPDATE public.quotes SET exchange_rate = 5.1 WHERE id = pg_temp.q(2);

-- convertido: baixar o valor confere de novo; subir e editar outro campo nao
ALTER TABLE public.quotes DISABLE TRIGGER trg_quotes_guard_client_approval;
UPDATE public.quotes SET status = 'approved' WHERE id = pg_temp.q(3);
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.fn_convert_quote_to_sale(pg_temp.q(3));
SET LOCAL ROLE authenticated;
SELECT pg_temp.igual((SELECT status FROM public.quotes WHERE id = pg_temp.q(3)), 'converted', 'convertido');
UPDATE public.quotes SET total_value = 3600 WHERE id = pg_temp.q(3);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET total_value = 100 WHERE id = pg_temp.q(3)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
UPDATE public.quotes SET total_value = 4000, notes = 'obs' WHERE id = pg_temp.q(3);
-- rascunho nao pula para convertido sem a conferencia
UPDATE public.quotes SET total_value = 1000 WHERE id = pg_temp.q(4);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'converted' WHERE id = pg_temp.q(4)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
RESET ROLE;
-- pedido que ja estava confirmado antes do bloqueio: a conversao termina
SELECT pg_temp.logar(NULL);
UPDATE public.quotes SET status = 'approved', total_value = 1000 WHERE id = pg_temp.q(1);
UPDATE public.quote_items SET unit_price = 1000, total_price = 1000 WHERE quote_id = pg_temp.q(1);
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste');
SELECT pg_temp.logar(NULL);
UPDATE public.orders SET status = 'confirmed', total = 1000 WHERE quote_id = pg_temp.q(1);
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste');
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.fn_convert_quote_to_sale(pg_temp.q(1));
SELECT pg_temp.igual((SELECT status FROM public.quotes WHERE id = pg_temp.q(1)), 'converted', 'pedido confirmado nao muda');
ROLLBACK;
\echo 'orcamento_em_reais_e_convertido: ok'
