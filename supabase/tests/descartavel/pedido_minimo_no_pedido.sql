-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270335000000_excecao_de_pedido_minimo.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/pedido_minimo_no_pedido.sql
\ir preparo_pedido_minimo.psql

-- orcamentos que chegam aprovados pela integracao e viram pedido pendente
INSERT INTO public.quotes (id, client_name, title, quote_number, total_value, status, created_by) SELECT
  pg_temp.q(n), 'C', 'gifts ' || n, 'T' || n, CASE n WHEN 4 THEN 5000 ELSE 2000 END, 'sent', 'b0000000-0000-4000-8000-000000000001'
  FROM generate_series(1, 5) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
SELECT id, 'item', 1, total_value, total_value FROM public.quotes WHERE title LIKE 'gifts %';
INSERT INTO public.quote_client_approval_evidence (quote_id, source, sender_email)
SELECT id, 'fuxico', 'c@empresa.com.br' FROM public.quotes WHERE title LIKE 'gifts %';
UPDATE public.quotes q SET status = 'approved', approval_evidence_id = e.id
  FROM public.quote_client_approval_evidence e WHERE e.quote_id = q.id AND q.title LIKE 'gifts %';
SELECT pg_temp.igual((SELECT count(*) FROM public.orders o JOIN public.quotes q ON q.id = o.quote_id WHERE q.title LIKE 'gifts %' AND o.status = 'pending'), 5::bigint, 'pedidos nascem pendentes');
CREATE FUNCTION pg_temp.situacao(n int) RETURNS text LANGUAGE sql AS $$ SELECT status FROM public.orders WHERE quote_id = pg_temp.q(n) $$;

-- vendedor convertendo na tela: pede a autorizacao sozinho e espera, sem nada pela metade
SELECT pg_temp.logar(pg_temp.u(1));
SELECT pg_temp.igual((public.fn_convert_quote_to_sale(pg_temp.q(1))->>'aguardando_autorizacao')::boolean, true, 'espera autorizacao');
SELECT pg_temp.igual((public.fn_convert_quote_to_sale(pg_temp.q(1))->>'aguardando_autorizacao')::boolean, true, 'de novo segue esperando');
SELECT pg_temp.igual((SELECT count(*) FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(1) AND solicitado_por = pg_temp.u(1) AND decisao IS NULL), 1::bigint, 'uma solicitacao, em nome do vendedor');
SELECT pg_temp.igual((SELECT status FROM public.quotes WHERE id = pg_temp.q(1)), 'approved', 'orcamento nao converte');
SELECT pg_temp.igual(pg_temp.situacao(1), 'pending', 'segue pendente');
SELECT pg_temp.igual((SELECT count(*) FROM public.sales WHERE client_name = 'C' AND source = 'quote_conversion'), 0::bigint, 'nenhuma venda criada');
-- admin mudando o pedido direto tambem nao passa
SELECT pg_temp.logar(pg_temp.u(4));
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET status = 'confirmed' WHERE quote_id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
SELECT pg_temp.deve_falhar($$UPDATE public.orders SET status = 'preparing' WHERE quote_id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- integracao confirmando: o pedido fica pendente e a gestao e avisada, sem erro
SELECT pg_temp.logar(NULL);
UPDATE public.orders SET status = 'confirmed' WHERE quote_id = pg_temp.q(2);
SELECT pg_temp.igual(pg_temp.situacao(2), 'pending', 'segurado');
INSERT INTO public.orders (id, order_number, status, total, quote_id) VALUES ('e0000000-0000-4000-8000-00000000000a', 'PED-DIRETO', 'confirmed', 100, NULL);
SELECT pg_temp.igual((SELECT status FROM public.orders WHERE order_number = 'PED-DIRETO'), 'pending', 'pedido direto tambem espera');
SELECT pg_temp.igual((SELECT count(*) FROM public.notifications WHERE user_id = pg_temp.u(2) AND title = 'Pedido abaixo do minimo aguardando excecao'), 2::bigint, 'gestao avisada');
SELECT pg_temp.igual((SELECT count(*) FROM public.order_status_events e JOIN public.orders o ON o.id = e.order_id WHERE o.quote_id = pg_temp.q(2) AND e.status = 'confirmed'), 0::bigint, 'trilha nao registra o que nao valeu');
-- integracao segurada tambem pede a autorizacao, em nome do vendedor do orcamento
SELECT pg_temp.igual((SELECT count(*) FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(2) AND solicitado_por = pg_temp.u(1) AND decisao IS NULL), 1::bigint, 'integracao gera a solicitacao');
-- a mesma excecao aprovada libera
SELECT pg_temp.logar(pg_temp.u(2));
UPDATE public.comercial_excecao SET decisao = 'aprovada' WHERE referencia_id = pg_temp.q(1);
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.fn_convert_quote_to_sale(pg_temp.q(1));
SELECT pg_temp.igual(pg_temp.situacao(1), 'confirmed', 'confirmado com excecao');
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(1), pg_temp.u(1), pg_temp.u(2))$$, 'ORCAMENTO_FORA_DE_FASE');
-- acima do minimo segue sem nada
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.fn_convert_quote_to_sale(pg_temp.q(4));
SELECT pg_temp.igual(pg_temp.situacao(4), 'confirmed', 'acima do minimo');

-- no modo avisar confirma, e a gestao fica sabendo
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste');
SELECT pg_temp.logar(pg_temp.u(1));
SELECT public.fn_convert_quote_to_sale(pg_temp.q(3));
SELECT pg_temp.igual(pg_temp.situacao(3), 'confirmed', 'avisar confirma');
SELECT pg_temp.igual((SELECT count(*) FROM public.notifications WHERE user_id = pg_temp.u(2) AND title = 'Pedido confirmado abaixo do minimo'), 1::bigint, 'aviso a gestao');
-- pedido que ja estava confirmado anda normalmente depois de ligar o bloqueio
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'bloquear', 'teste');
SELECT pg_temp.logar(pg_temp.u(4));
UPDATE public.orders SET status = 'preparing' WHERE quote_id = pg_temp.q(3);
SELECT pg_temp.igual(pg_temp.situacao(3), 'preparing', 'pedido existente nao muda');
ROLLBACK;
\echo 'pedido_minimo_no_pedido: ok'
