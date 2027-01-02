-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/migrations/20270430000000_papel_coordenador_financeiro.sql
--   psql <url> -f supabase/migrations/20270430010000_pedido_minimo_so_a_coordenacao_decide.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/pedido_minimo_so_a_coordenacao.sql
--
-- E715: abaixo do minimo so passa com o Coordenador Comercial ou a Coordenacao do Financeiro.
-- Pessoas: 1 vendedor · 2 coordenador comercial · 3 outro vendedor · 4 admin ·
--          5 coordenacao do financeiro · 6 gestor
\ir preparo_pedido_minimo.psql

INSERT INTO auth.users (id, email) VALUES
  (pg_temp.u(5), 'financeiro@teste.local'), (pg_temp.u(6), 'gestor@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES
  (pg_temp.u(5), 'coordenador_financeiro'), (pg_temp.u(6), 'manager');

INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, status, created_by)
SELECT pg_temp.q(n), 'Cliente Ficticio', 'e715 ' || n, 'E715-' || n,
       CASE n WHEN 1 THEN 3499.99 WHEN 2 THEN 3500 ELSE 2000 END, 'draft',
       'b0000000-0000-4000-8000-000000000001'
  FROM generate_series(1, 5) n;
CREATE FUNCTION pg_temp.pendentes(n int) RETURNS bigint LANGUAGE sql AS $$
  SELECT count(*) FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(n) AND decisao IS NULL $$;
CREATE FUNCTION pg_temp.avisos(n int, titulo text) RETURNS bigint LANGUAGE sql AS $$
  SELECT count(*) FROM public.notifications WHERE user_id = pg_temp.u(n) AND title = titulo $$;
CREATE FUNCTION pg_temp.decidir(n int, d text) RETURNS bigint LANGUAGE sql AS $$
  WITH u AS (UPDATE public.comercial_excecao SET decisao = d WHERE referencia_id = pg_temp.q(n)
              AND tipo = 'pedido_minimo' AND decisao IS NULL RETURNING 1)
  SELECT count(*) FROM u $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- ---------------- valor: 3.499,99 espera, 3.500,00 segue
SELECT pg_temp.logar(NULL);
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, true, '3499,99 barrado');
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, true, 'reenvio');
SELECT pg_temp.igual(pg_temp.pendentes(1), 1::bigint, 'uma pendente por orcamento');
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(2))->>'bloqueado')::boolean, false, '3500 segue');
SELECT pg_temp.igual(pg_temp.pendentes(2), 0::bigint, '3500 nao pede nada');

-- ---------------- aviso: os dois papeis, sem admin nem gestor
SELECT pg_temp.igual(pg_temp.avisos(2, 'Orcamento abaixo do minimo aguardando decisao'), 1::bigint, 'comercial avisado');
SELECT pg_temp.igual(pg_temp.avisos(5, 'Orcamento abaixo do minimo aguardando decisao'), 1::bigint, 'financeiro avisado');
SELECT pg_temp.igual(pg_temp.avisos(4, 'Orcamento abaixo do minimo aguardando decisao'), 0::bigint, 'admin fora');
SELECT pg_temp.igual(pg_temp.avisos(6, 'Orcamento abaixo do minimo aguardando decisao'), 0::bigint, 'gestor fora');

-- ---------------- quem decide
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;
SELECT pg_temp.igual(pg_temp.decidir(1, 'aprovada'), 0::bigint, 'vendedor nao alcanca');
SELECT pg_temp.deve_falhar($$SELECT * FROM public.pedido_minimo_fila()$$, 'not_authorized');
SELECT pg_temp.logar(pg_temp.u(4));
SELECT pg_temp.deve_falhar($$SELECT pg_temp.decidir(1, 'aprovada')$$, 'SO_COORDENACAO_DECIDE');
SELECT pg_temp.deve_falhar($$SELECT pg_temp.decidir(1, 'recusada')$$, 'SO_COORDENACAO_DECIDE');
SELECT pg_temp.igual((SELECT pode_decidir FROM public.pedido_minimo_fila() WHERE quote_id = pg_temp.q(1)), false, 'admin ve sem botao');
SELECT pg_temp.logar(pg_temp.u(6));
SELECT pg_temp.deve_falhar($$SELECT pg_temp.decidir(1, 'aprovada')$$, 'SO_COORDENACAO_DECIDE');
SELECT pg_temp.logar(pg_temp.u(5));
SELECT pg_temp.igual((SELECT (numero, cliente, valor, pode_decidir)::text FROM public.pedido_minimo_fila() WHERE quote_id = pg_temp.q(1)),
  '(E715-1,"Cliente Ficticio",3499.99,t)', 'financeiro ve numero, cliente e valor');
SELECT pg_temp.igual(pg_temp.decidir(1, 'aprovada'), 1::bigint, 'financeiro aprova');
RESET ROLE;
SELECT pg_temp.igual((SELECT decidido_por FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(1)), pg_temp.u(5), 'quem decidiu fica registrado');
SELECT pg_temp.igual(pg_temp.avisos(1, 'Pode seguir: excecao de pedido minimo aprovada'), 1::bigint, 'vendedor avisado da aprovacao');

-- ---------------- aprovado e depois reduzido
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;
UPDATE public.quotes SET total_value = 3000 WHERE id = pg_temp.q(1);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
UPDATE public.quotes SET total_value = 3499.99 WHERE id = pg_temp.q(1);
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = pg_temp.q(1);

-- ---------------- recusa avisa quem pediu; o comercial tambem decide
RESET ROLE;
SELECT pg_temp.logar(NULL);
SELECT public.orcamento_preparar_envio(pg_temp.q(3));
SELECT pg_temp.logar(pg_temp.u(2));
SET LOCAL ROLE authenticated;
SELECT pg_temp.igual(pg_temp.decidir(3, 'recusada'), 1::bigint, 'comercial recusa');
RESET ROLE;
SELECT pg_temp.igual(pg_temp.avisos(1, 'Excecao de pedido minimo recusada'), 1::bigint, 'vendedor avisado da recusa');

-- ---------------- outra moeda: US$ 600 a 5,5 = R$ 3.300 espera; a 6 = R$ 3.600 segue
SELECT pg_temp.logar(NULL);
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, currency, exchange_rate) VALUES
  (pg_temp.q(6), 'Cliente Ficticio', 'dolar abaixo', 600, 'draft', 'b0000000-0000-4000-8000-000000000001', 'USD', 5.5),
  (pg_temp.q(7), 'Cliente Ficticio', 'dolar acima', 600, 'draft', 'b0000000-0000-4000-8000-000000000001', 'USD', 6);
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(6))->>'bloqueado')::boolean, true, 'dolar abaixo');
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(7))->>'bloqueado')::boolean, false, 'dolar acima');
SELECT pg_temp.igual((SELECT valor_referencia FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(6)), 3300::numeric(15,2), 'em reais');

-- ---------------- quem pede e um dos dois: so o outro aprova
-- a pessoa do financeiro tambem vende: o orcamento e dela
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES ('b0000000-0000-4000-8000-000000000005', 'Financeiro', pg_temp.u(5));
UPDATE public.quotes SET created_by = 'b0000000-0000-4000-8000-000000000005' WHERE id = pg_temp.q(4);
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(4), pg_temp.u(5), pg_temp.u(5))$$, 'NAO_DECIDE_O_PROPRIO');
SELECT pg_temp.excecao(pg_temp.q(4), pg_temp.u(5), pg_temp.u(2));
SELECT pg_temp.igual((SELECT decidido_por FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(4)), pg_temp.u(2), 'o outro aprova');

-- ---------------- ninguem cria aprovada, nem a chave de servico
SELECT pg_temp.logar(NULL);
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, decisao) VALUES ('pedido_minimo', pg_temp.q(5), 'forcada', 'aprovada')$$, 'SO_COORDENACAO_DECIDE');

-- ---------------- integracao com orcamento ja convertido e pedido esperando
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  (pg_temp.q(8), 'Cliente Ficticio', 'convertido', 2000, 'sent', 'b0000000-0000-4000-8000-000000000001');
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price) VALUES (pg_temp.q(8), 'item', 1, 2000, 2000);
INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email) VALUES (pg_temp.q(8), 'fuxico', 'cliente@empresa.com.br');
UPDATE public.quotes q SET status = 'approved', approval_evidence_id = e.id
  FROM public.quote_client_approval_evidence e WHERE e.quote_id = q.id AND q.id = pg_temp.q(8);
UPDATE public.quotes SET status = 'converted' WHERE id = pg_temp.q(8);
UPDATE public.orders SET order_number = 'E715-INTEGRA' WHERE quote_id = pg_temp.q(8);
UPDATE public.orders SET status = 'confirmed' WHERE order_number = 'E715-INTEGRA';
SELECT pg_temp.igual((SELECT status FROM public.orders WHERE order_number = 'E715-INTEGRA'), 'pending', 'pedido espera');
SELECT pg_temp.igual(pg_temp.pendentes(8), 1::bigint, 'integracao gera a solicitacao');

-- ---------------- frete nao mudou: admin decide, financeiro nem alcanca
INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('frete', pg_temp.q(5), 'frete', pg_temp.u(1));
SELECT pg_temp.logar(pg_temp.u(5));
SET LOCAL ROLE authenticated;
SELECT pg_temp.igual((SELECT count(*) FROM public.comercial_excecao WHERE tipo = 'frete'), 0::bigint, 'financeiro nao ve frete');
SELECT pg_temp.logar(pg_temp.u(4));
UPDATE public.comercial_excecao SET decisao = 'aprovada' WHERE tipo = 'frete' AND referencia_id = pg_temp.q(5);
SELECT pg_temp.igual((SELECT decisao FROM public.comercial_excecao WHERE tipo = 'frete' AND referencia_id = pg_temp.q(5)), 'aprovada', 'frete como antes');
RESET ROLE;

-- ---------------- ninguem com os papeis: 'bloquear' e recusado, 'avisar' grava, e o aviso cai na gestao
DELETE FROM public.user_roles WHERE role::text IN ('coordenador_comercial', 'coordenador_financeiro');
SELECT pg_temp.logar(pg_temp.u(4));
SELECT pg_temp.deve_falhar($$SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste')$$, 'SEM_QUEM_DECIDA');
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste');
SELECT pg_temp.logar(NULL);
INSERT INTO public.orders (order_number, status, total, quote_id) VALUES ('E715-AVISA', 'confirmed', 100, NULL);
SELECT pg_temp.igual((SELECT status FROM public.orders WHERE order_number = 'E715-AVISA'), 'confirmed', 'avisar nao segura');
SELECT pg_temp.igual(pg_temp.avisos(4, 'Pedido confirmado abaixo do minimo'), 1::bigint, 'sem coordenacao, a gestao sabe');
-- so a coordenacao do financeiro ja basta para ligar o bloqueio
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(5), 'coordenador_financeiro');
SELECT pg_temp.logar(pg_temp.u(4));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste');
ROLLBACK;
\echo 'pedido_minimo_so_a_coordenacao: ok'
