-- SO EM BANCO DESCARTAVEL (cria orcamentos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270335000000_excecao_de_pedido_minimo.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/excecao_de_pedido_minimo.sql
BEGIN;
CREATE FUNCTION pg_temp.logar(p uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
         set_config('request.jwt.claim.role', 'authenticated', true);
$$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a0000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d0000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.deve_falhar(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN
      RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM;
    END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria ter falhado: %', p_sql;
END $$;
CREATE FUNCTION pg_temp.igual(a anyelement, b anyelement, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF a IS DISTINCT FROM b THEN RAISE EXCEPTION '%: veio % e esperava %', m, a, b; END IF; END $$;

INSERT INTO auth.users (id, email) VALUES
  (pg_temp.u(1), 'vend1@teste.local'), (pg_temp.u(2), 'coord@teste.local'), (pg_temp.u(3), 'vend2@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(2), 'coordenador_comercial');
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Vendedor 1', pg_temp.u(1)),
  ('b0000000-0000-4000-8000-000000000003', 'Vendedor 2', pg_temp.u(3));
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) VALUES
  (pg_temp.q(1), 'C', 'pequeno', 2000, 'draft', 'b0000000-0000-4000-8000-000000000001'),
  (pg_temp.q(2), 'C', 'enviado', 2000, 'sent', 'b0000000-0000-4000-8000-000000000001');
SELECT pg_temp.igual((SELECT pedido_minimo_modo FROM public.comercial_parametro_orcamento_vigente()), 'bloquear', 'modo em vigor');

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;
SELECT pg_temp.logar(pg_temp.u(1));
SET LOCAL ROLE authenticated;

-- sem excecao nao sai
SELECT pg_temp.deve_falhar($$UPDATE public.quotes SET status = 'sent' WHERE id = pg_temp.q(1)$$, 'ABAIXO_DO_PEDIDO_MINIMO');
-- pedido: motivo obrigatorio, so antes do envio, um por vez, sem nascer aprovado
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
RESET ROLE;
ROLLBACK;
\echo 'excecao_de_pedido_minimo: ok'
