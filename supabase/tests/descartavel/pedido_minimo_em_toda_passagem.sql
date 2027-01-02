-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270335000000_excecao_de_pedido_minimo.sql
--   psql <url> -f supabase/migrations/20270341000000_regras_do_pedido_moeda_encerramento_e_cobranca.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/pedido_minimo_em_toda_passagem.sql
\ir preparo_pedido_minimo.psql

INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, currency, exchange_rate, valid_until) VALUES
  (pg_temp.q(1), 'C', 'vencido', 2000, 'expired', 'b0000000-0000-4000-8000-000000000001', 'BRL', 1, current_date - 5),
  (pg_temp.q(2), 'C', 'rejeitado', 2000, 'rejected', 'b0000000-0000-4000-8000-000000000001', 'BRL', 1, current_date - 5),
  (pg_temp.q(3), 'C', 'enviado', 5000, 'sent', 'b0000000-0000-4000-8000-000000000001', 'BRL', 1, current_date + 3),
  (pg_temp.q(4), 'C', 'em dolar', 1000, 'draft', 'b0000000-0000-4000-8000-000000000001', 'USD', 5.5, NULL),
  (pg_temp.q(5), 'C', 'dolar sem taxa', 9000, 'draft', 'b0000000-0000-4000-8000-000000000001', 'USD', NULL, NULL);
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;

-- qualquer passagem para enviado confere, venha de onde vier
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(2)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- depois do envio, mudanca de valor, moeda ou taxa confere de novo; outro campo nao
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET total_value = 3000 WHERE id = pg_temp.q(3)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET currency = 'USD', exchange_rate = 6 WHERE id = pg_temp.q(3)$$, 'MOEDA_DA_INTEGRACAO');
UPDATE public.quotes SET notes = 'obs' WHERE id = pg_temp.q(3);
-- outra moeda vale pela taxa do orcamento: US$ 1.000 a 5,5 = R$ 5.500
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = pg_temp.q(4);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET exchange_rate = 6 WHERE id = pg_temp.q(4)$$, 'MOEDA_DA_INTEGRACAO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET currency = 'BRL', exchange_rate = 1 WHERE id = pg_temp.q(4)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(5)$$, 'ABAIXO_DO_PEDIDO_MINIMO');

-- a funcao do envio confere em qualquer situacao e nao devolve validade vencida
RESET ROLE;
SELECT pg_temp.logar(NULL);
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, true, 'vencido abaixo do minimo');
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(2))->>'bloqueado')::boolean, true, 'rejeitado abaixo do minimo');
SELECT pg_temp.igual((SELECT valid_until FROM public.quotes WHERE id = pg_temp.q(1)), current_date - 5, 'barrado nao mexe na validade');
-- o envio barrado ja pediu a autorizacao, em nome do vendedor: a coordenacao so decide
SELECT pg_temp.igual((SELECT count(*) FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(1) AND solicitado_por = pg_temp.u(1) AND decisao IS NULL), 1::bigint, 'uma solicitacao automatica');
SELECT pg_temp.logar(pg_temp.u(2));
UPDATE public.comercial_excecao SET decisao = 'aprovada' WHERE referencia_id = pg_temp.q(1);
SELECT pg_temp.logar(NULL);
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, false, 'com excecao libera');
SELECT pg_temp.igual((SELECT valid_until - (now() AT TIME ZONE 'America/Sao_Paulo')::date FROM public.quotes WHERE id = pg_temp.q(1)), 7, 'validade renovada');
SELECT pg_temp.logar(pg_temp.u(1));
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = pg_temp.q(1);
-- a excecao guarda o valor em reais
SELECT pg_temp.logar(NULL);
UPDATE public.quotes SET status = 'draft', exchange_rate = 3 WHERE id = pg_temp.q(4);
SELECT pg_temp.excecao(pg_temp.q(4), pg_temp.u(1), pg_temp.u(2));
SELECT pg_temp.igual((SELECT valor_referencia FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(4)), 3000::numeric(15,2), 'valor em reais');
-- no modo avisar nada disso barra
SELECT pg_temp.logar(pg_temp.u(2));
SELECT public.comercial_parametro_orcamento_definir(7, 3500, 'avisar', 'teste');
SELECT pg_temp.logar(pg_temp.u(1));
UPDATE public.quotes SET status = 'sent', sent_at = now(), valid_until = NULL WHERE id = pg_temp.q(2);
ROLLBACK;
\echo 'pedido_minimo_em_toda_passagem: ok'
