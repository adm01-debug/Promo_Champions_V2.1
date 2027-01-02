-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270335000000_excecao_de_pedido_minimo.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/excecao_de_pedido_minimo.sql
\ir preparo_pedido_minimo.psql

INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  (pg_temp.q(1), 'C', 'pequeno', 2000, 'draft', 'b0000000-0000-4000-8000-000000000001'),
  (pg_temp.q(2), 'C', 'virou pedido', 2000, 'sent', 'b0000000-0000-4000-8000-000000000001'),
  (pg_temp.q(3), 'C', 'da coordenacao', 2000, 'draft', NULL),
  (pg_temp.q(4), 'C', 'do admin', 2000, 'draft', NULL);
INSERT INTO public.orders (order_number, status, total, quote_id) VALUES ('PED-JA-CONFIRMADO', 'confirmed', 9000, pg_temp.q(2));

SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;

-- sem excecao nao sai
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- pedido: motivo obrigatorio, so antes de virar pedido, um por vez, sem nascer aprovado
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('pedido_minimo', pg_temp.q(1), 'x', pg_temp.u(1))$$, 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('pedido_minimo', pg_temp.q(2), 'cliente novo', pg_temp.u(1))$$, 'ORCAMENTO_FORA_DE_FASE');
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por, decisao) VALUES ('pedido_minimo', pg_temp.q(1), 'cliente novo', pg_temp.u(1), 'aprovada')$$, 'row-level security');
INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por, valor_referencia)
VALUES ('pedido_minimo', pg_temp.q(1), 'cliente novo com recompra', pg_temp.u(1), 1);
SELECT pg_temp.igual((SELECT valor_referencia FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(1)), 2000::numeric(15,2), 'valor vem do orcamento, nao da tela');
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('pedido_minimo', pg_temp.q(1), 'de novo', pg_temp.u(1))$$, 'comercial_excecao_minimo_uma_pendente');
-- vendedor nao se aprova: a policy nao deixa a linha ser alcancada
UPDATE public.comercial_excecao SET decisao = 'aprovada' WHERE referencia_id = pg_temp.q(1);
SELECT pg_temp.igual((SELECT decisao FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(1)), NULL, 'vendedor nao decide');
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- outro vendedor nao pede por orcamento alheio
SELECT pg_temp.logar(pg_temp.u(3));
SELECT pg_temp.deve_falhar($$INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('pedido_minimo', pg_temp.q(1), 'nao e meu', pg_temp.u(3))$$, 'ORCAMENTO_NAO_ENCONTRADO');
-- frete e prazo seguem como eram
INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por) VALUES ('frete', gen_random_uuid(), 'x', pg_temp.u(3));

SELECT pg_temp.logar(pg_temp.u(2));
SELECT pg_temp.deve_falhar($$UPDATE public.comercial_excecao SET valor_referencia = 1 WHERE referencia_id = pg_temp.q(1)$$, 'EXCECAO_NAO_MUDA');
UPDATE public.comercial_excecao SET decisao = 'aprovada', observacao = 'ok' WHERE referencia_id = pg_temp.q(1);

RESET ROLE;
SELECT pg_temp.igual((SELECT count(*) FROM public.notifications WHERE type = 'excecao_pedido_minimo' AND user_id = pg_temp.u(2)), 1::bigint, 'coordenador avisado');
SELECT pg_temp.igual((SELECT count(*) FROM public.notifications WHERE type = 'excecao_pedido_minimo' AND user_id = pg_temp.u(1)), 1::bigint, 'vendedor avisado');
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;
-- aprovado por 2000: abaixo disso continua barrado
UPDATE public.quotes SET total_value = 1500 WHERE id = pg_temp.q(1);
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
RESET ROLE;
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, true, 'edge barra valor menor que o aprovado');
SET LOCAL ROLE authenticated;
UPDATE public.quotes SET total_value = 2000 WHERE id = pg_temp.q(1);
RESET ROLE;
SELECT pg_temp.igual((public.orcamento_preparar_envio(pg_temp.q(1))->>'bloqueado')::boolean, false, 'edge libera');
SET LOCAL ROLE authenticated;
UPDATE public.quotes SET status = 'sent', sent_at = now() WHERE id = pg_temp.q(1);
SELECT pg_temp.igual((SELECT status FROM public.quotes WHERE id = pg_temp.q(1)), 'sent', 'saiu com excecao');

-- sem valor fechado nao ha o que aprovar
RESET ROLE;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES (pg_temp.q(5), 'C', 'sem valor', 0, 'draft', 'b0000000-0000-4000-8000-000000000001');
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(5), pg_temp.u(1), pg_temp.u(2))$$, 'ORCAMENTO_SEM_VALOR');
SET LOCAL ROLE authenticated;

-- quem pede nao decide, qualquer que seja o papel; so a outra coordenacao decide
RESET ROLE;
INSERT INTO auth.users (id, email) VALUES (pg_temp.u(5), 'financeiro@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(5), 'coordenador_financeiro');
SET LOCAL ROLE authenticated;
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(3), pg_temp.u(2), pg_temp.u(2))$$, 'NAO_DECIDE_O_PROPRIO');
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(4), pg_temp.u(4), pg_temp.u(4))$$, 'NAO_DECIDE_O_PROPRIO');
SELECT pg_temp.deve_falhar($$SELECT pg_temp.excecao(pg_temp.q(3), pg_temp.u(2), pg_temp.u(4))$$, 'SO_COORDENACAO_DECIDE');
SELECT pg_temp.excecao(pg_temp.q(3), pg_temp.u(2), pg_temp.u(5));
SELECT pg_temp.igual((SELECT decisao FROM public.comercial_excecao WHERE referencia_id = pg_temp.q(3)), 'aprovada', 'outra coordenacao decide');
RESET ROLE;
ROLLBACK;
\echo 'excecao_de_pedido_minimo: ok'
