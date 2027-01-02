-- Etapa E378, ponta a ponta com a trava LIGADA: o Financeiro decide, o pedido recebe,
-- so o Financeiro marca o sinal como pago e a producao so e aceita depois disso.
--
-- SO EM BANCO DESCARTAVEL com a estrutura completa (liga a trava e cria pedidos).
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/sinal_pago_do_financeiro_libera.sql
BEGIN;

CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; RAISE NOTICE 'ok: %', m; END $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e3780000-0000-4000-8000-00000000000' || n)::uuid $$;
-- tenta levar a producao; devolve 'aceito' ou o codigo da recusa
CREATE FUNCTION pg_temp.produz(n int, extra text DEFAULT '') RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('UPDATE public.orders SET status = ''preparing''%s WHERE id = %L', extra, pg_temp.o(n));
  RETURN 'aceito';
EXCEPTION WHEN OTHERS THEN
  RETURN COALESCE(substring(SQLERRM from '^\[([A-Z_]+)\]'), SQLERRM);
END $$;
CREATE FUNCTION pg_temp.paga(n int, natureza text, quitado boolean, pagamento text, quando text) RETURNS void LANGUAGE sql AS $$
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
  VALUES (gen_random_uuid(), 'titulo.pago', 'finance',
          jsonb_build_object('finance_titulo_id', 't' || n, 'champions_pedido_id', pg_temp.o(n)),
          jsonb_build_object('numero', '1', 'pagamento_id', pagamento, 'natureza', natureza, 'valor', 500,
                             'pago_em', quando, 'quitado', quitado), now()) $$;
CREATE FUNCTION pg_temp.entra(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', p::text, true) $$;

INSERT INTO public.app_config (key, value) VALUES ('e378_trava_de_producao', '"ligada"')
  ON CONFLICT (key) DO UPDATE SET value = '"ligada"';
INSERT INTO auth.users (id, email) VALUES ('a3780000-0000-4000-8000-000000000001', 'v.e378@teste.local'), ('a3780000-0000-4000-8000-000000000002', 'g.e378@teste.local');
DELETE FROM public.user_roles WHERE user_id::text LIKE 'a3780000%';
INSERT INTO public.user_roles (user_id, role) VALUES ('a3780000-0000-4000-8000-000000000001', 'salesperson'), ('a3780000-0000-4000-8000-000000000002', 'admin');
INSERT INTO public.orders (id, order_number, status, created_at)
SELECT pg_temp.o(n), 'E378-' || n, 'pending', now() - interval '20 days' FROM generate_series(1, 5) n;

-- recepcao pelos dois caminhos que o Financeiro usa:
--   porta assinada (receive-credit-decision -> aplicar_decisao_credito): percentual e valor;
--   barramento (credito.decidido): o contrato so leva o percentual.
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(n), p_decisao => 'aprovado', p_sinal_percentual => 50,
         p_sinal_valor => 500, p_modo_fiscal => 'venda_na_saida')
  FROM generate_series(1, 3) n;
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
VALUES (gen_random_uuid(), 'credito.decidido', 'finance',
        jsonb_build_object('champions_pedido_id', pg_temp.o(4), 'champions_credito_id', 'c4', 'finance_analise_id', 'a4'),
        '{"decisao": "aprovado", "decidido_em": "2026-12-20T12:00:00Z", "sinal_percentual": 50, "modo_fiscal": "venda_na_saida"}', now());
SELECT pg_temp.exige((SELECT (sinal_percentual, sinal_valor, modo_fiscal) = (50, 500, 'venda_na_saida') FROM public.orders WHERE id = pg_temp.o(1)),
  'recepcao pela porta: percentual, valor e modo fiscal gravados no pedido');
SELECT pg_temp.exige((SELECT sinal_percentual = 50 AND sinal_valor IS NULL AND modo_fiscal = 'venda_na_saida' FROM public.orders WHERE id = pg_temp.o(4)),
  'recepcao pelo barramento: percentual e modo fiscal gravados no pedido');

-- sem sinal pago nao produz (pedido antigo: continua barrado, nada e cancelado)
SELECT pg_temp.exige(pg_temp.produz(1) = 'PEDIDO_SEM_SINAL_PAGO', 'sinal nao pago: recusado');
SELECT pg_temp.exige((SELECT status = 'pending' FROM public.orders WHERE id = pg_temp.o(1)), 'recusa nao muda o status');
SELECT pg_temp.exige(pg_temp.produz(4) = 'PEDIDO_SEM_SINAL_PAGO', 'sinal so em percentual e nao pago: recusado');
SELECT pg_temp.exige(pg_temp.produz(5) = 'PEDIDO_SEM_MODO_FISCAL', 'sem nenhuma decisao: recusado');

-- quem esta logado nao marca o sinal como pago, nem no mesmo comando da producao
SELECT pg_temp.entra('a3780000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
UPDATE public.orders SET sinal_pago_em = now() WHERE id = pg_temp.o(2);
RESET ROLE;
SELECT pg_temp.exige((SELECT sinal_pago_em IS NULL FROM public.orders WHERE id = pg_temp.o(2)), 'administrador nao grava sinal_pago_em');
SET LOCAL ROLE authenticated;
SELECT pg_temp.exige(pg_temp.produz(2, ', sinal_pago_em = now()') = 'PEDIDO_SEM_SINAL_PAGO', 'pagamento e producao no mesmo comando: recusado');
SELECT pg_temp.exige(pg_temp.produz(3, ', sinal_valor = 0, sinal_percentual = 0') = 'PEDIDO_SEM_SINAL_PAGO', 'zerar o sinal no mesmo comando: recusado');
RESET ROLE;
SELECT pg_temp.entra('a3780000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.sinal_confirmar_por_evento('e3780000-0000-4000-8000-000000000001', 500, now(), 'x', NULL);
  RAISE EXCEPTION 'falhou: usuario comum confirmou o sinal';
EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok: usuario comum nao confirma o sinal';
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true);

-- o que NAO libera
SELECT pg_temp.paga(1, 'saldo', true, 'p-saldo', '2027-01-01T08:00:00Z');
SELECT pg_temp.paga(1, 'sinal', false, 'p-parte', '2027-01-01T09:00:00Z');
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
VALUES (gen_random_uuid(), 'sinal.pago', 'outro-sistema', jsonb_build_object('pedido', pg_temp.o(1)), '{"valor": 500}', now());
SELECT pg_temp.exige((SELECT sinal_pago_em IS NULL FROM public.orders WHERE id = pg_temp.o(1)) AND pg_temp.produz(1) = 'PEDIDO_SEM_SINAL_PAGO',
  'saldo, pagamento em parte e aviso de outra origem nao liberam');

-- o pagamento do sinal pelo contrato libera
SELECT pg_temp.paga(1, 'sinal', true, 'p1', '2027-01-01T10:00:00Z');
SELECT pg_temp.paga(1, 'sinal', true, 'p1', '2027-01-01T10:00:00Z');
SELECT pg_temp.paga(1, 'sinal', true, 'p1-outro', '2027-01-01T11:00:00Z');
SELECT pg_temp.exige((SELECT sinal_pago_em = '2027-01-01T10:00:00Z' FROM public.orders WHERE id = pg_temp.o(1)), 'titulo.pago do sinal grava a data; repetir nao muda');
SELECT pg_temp.exige(pg_temp.produz(1) = 'aceito', 'sinal pago e modo fiscal decidido: producao aceita');
SELECT pg_temp.paga(4, 'sinal', true, 'p4', '2027-01-01T10:00:00Z');
SELECT pg_temp.exige(pg_temp.produz(4) = 'aceito', 'sinal em percentual, depois de pago: producao aceita');

-- inserir ja em producao continua recusado; chave desligada nao trava
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orders WHERE order_number = 'E378-NASCE'), 'preparo do insert');
DO $$ BEGIN
  INSERT INTO public.orders (order_number, status, sinal_pago_em) VALUES ('E378-NASCE', 'preparing', now());
  RAISE EXCEPTION 'falhou: pedido nasceu em producao';
EXCEPTION WHEN invalid_parameter_value THEN RAISE NOTICE 'ok: pedido nao nasce em producao';
END $$;
UPDATE public.app_config SET value = '"desligada"' WHERE key = 'e378_trava_de_producao';
SELECT pg_temp.exige(pg_temp.produz(5) = 'aceito', 'chave desligada: trava nao atua');
SELECT 'OK sinal_pago_do_financeiro_libera' AS resultado;
ROLLBACK;
