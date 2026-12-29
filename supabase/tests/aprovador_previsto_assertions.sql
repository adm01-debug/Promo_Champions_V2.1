-- pre-migration: SELECT (to_regclass('private.alteracao_pedido_aprovador_previsto') IS NOT NULL)::int
-- Asserções da migration 20270351000000 (aprovador cadastrado antes de ter conta).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/aprovador_previsto_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a6000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text, true),
          set_config('request.jwt.claim.sub', pg_temp.u(n)::text, true);
END $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '%' || p_codigo || '%' OR SQLERRM LIKE 'falhou%' THEN RAISE; END IF;
END $$;
-- como a tela ve: "area email com-conta"
CREATE FUNCTION pg_temp.lista() RETURNS text LANGUAGE sql AS $$
  SELECT string_agg(area || ' ' || email || ' ' || (user_id IS NOT NULL), ', ' ORDER BY area, email)
    FROM public.alteracao_pedido_aprovadores() WHERE email LIKE '%@previsto.local' $$;

INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
  (pg_temp.u(1), 'admin@previsto.local', now()), (pg_temp.u(2), 'vendedor@previsto.local', now()),
  (pg_temp.u(3), 'tem.conta@previsto.local', now()), (pg_temp.u(4), 'nao.confirmou@previsto.local', NULL);
DELETE FROM public.user_roles WHERE user_id IN (SELECT pg_temp.u(n) FROM generate_series(1, 4) n);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin'), (pg_temp.u(2), 'salesperson');

-- 1. so administrador, com area e e-mail validos
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT public.alteracao_pedido_aprovador_definir('compras', 'vendedor@previsto.local', true)$$, 'not_authorized');
SELECT pg_temp.recusa($$SELECT * FROM public.alteracao_pedido_aprovadores()$$, 'not_authorized');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa($$SELECT public.alteracao_pedido_aprovador_definir('direcao', 'x@previsto.local', true)$$, 'AREA_INVALIDA');
SELECT pg_temp.recusa($$SELECT public.alteracao_pedido_aprovador_definir('compras', 'x previsto@previsto.local', true)$$, 'EMAIL_INVALIDO');
SELECT pg_temp.recusa($$SELECT public.alteracao_pedido_aprovador_definir('compras', NULL, true)$$, 'EMAIL_INVALIDO');

-- 2. com conta confirmada aprova ja; sem conta, ou sem confirmar o e-mail, fica prevista
SELECT public.alteracao_pedido_aprovador_definir('compras', 'Tem.Conta@previsto.local', true),
       public.alteracao_pedido_aprovador_definir('financeiro', '  Vai.Chegar@previsto.local ', true),
       public.alteracao_pedido_aprovador_definir('financeiro', 'vai.chegar@previsto.local', true),
       public.alteracao_pedido_aprovador_definir('arte_final', 'vai.chegar@previsto.local', true),
       public.alteracao_pedido_aprovador_definir('arte_final', 'nao.confirmou@previsto.local', true),
       public.alteracao_pedido_aprovador_definir('compras', 'desistiu@previsto.local', true);
SELECT pg_temp.exige(pg_temp.lista() = 'arte_final nao.confirmou@previsto.local false, arte_final vai.chegar@previsto.local false, compras desistiu@previsto.local false, compras tem.conta@previsto.local true, financeiro vai.chegar@previsto.local false', 'cadastro: ' || pg_temp.lista());
SELECT pg_temp.exige(private.alteracao_pedido_areas_de(pg_temp.u(4)) = '{}', 'sem confirmar o e-mail nao aprova');

-- 3. tirar vale para a pessoa prevista e para quem ja aprova, e tirar quem nao esta la nao cria nada
SELECT public.alteracao_pedido_aprovador_definir('compras', 'desistiu@previsto.local', false),
       public.alteracao_pedido_aprovador_definir('financeiro', 'tem.conta@previsto.local', false);
SELECT pg_temp.exige(pg_temp.lista() NOT LIKE '%desistiu%', 'previsto sai da lista');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.alteracao_pedido_aprovador WHERE user_id = pg_temp.u(3) AND area = 'financeiro'), 'tirar quem nunca aprovou nao cria registro');
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (pg_temp.u(6), 'desistiu@previsto.local', now());
SELECT pg_temp.exige(private.alteracao_pedido_areas_de(pg_temp.u(6)) = '{}', 'quem saiu da lista nao aprova ao chegar');

-- 4. alteracao aberta antes de a pessoa chegar
ALTER TABLE public.orders DISABLE TRIGGER USER;
INSERT INTO public.orders (id, order_number, status, total) VALUES
  ('e6000000-0000-4000-8000-000000000001', 'AP-1', 'confirmed', 10), ('e6000000-0000-4000-8000-000000000002', 'AP-2', 'confirmed', 10);
ALTER TABLE public.orders ENABLE TRIGGER USER;
INSERT INTO public.alteracao_pedido (id, order_id, itens, valor_anterior, valor_novo, motivo, solicitado_por) VALUES
  ('f6000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000001', '[]', 10, 10, 'mudou a cor', pg_temp.u(2)),
  ('f6000000-0000-4000-8000-000000000002', 'e6000000-0000-4000-8000-000000000002', '[]', 10, 10, 'outra', pg_temp.u(2));
UPDATE public.alteracao_pedido SET status = 'recusada', encerrada_em = now() WHERE id = 'f6000000-0000-4000-8000-000000000002';

-- 5. a conta nasce sem confirmar: nada muda. Confirmou: aprova nas duas areas e e avisada da que esta aberta
INSERT INTO auth.users (id, email) VALUES (pg_temp.u(5), 'VAI.chegar@previsto.local');
SELECT pg_temp.exige(private.alteracao_pedido_areas_de(pg_temp.u(5)) = '{}', 'conta sem confirmar nao aprova');
UPDATE auth.users SET email_confirmed_at = now() WHERE id = pg_temp.u(5);
SELECT pg_temp.exige((SELECT array_agg(x ORDER BY x) = ARRAY['arte_final', 'financeiro'] FROM unnest(private.alteracao_pedido_areas_de(pg_temp.u(5))) x), 'confirmou: aprova nas areas previstas');
SELECT pg_temp.exige(lower(pg_temp.lista()) LIKE '%arte_final vai.chegar@previsto.local true%financeiro vai.chegar@previsto.local true%' AND lower(pg_temp.lista()) NOT LIKE '%vai.chegar@previsto.local false%', 'sai dos previstos');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(metadata->>'order_id' = 'e6000000-0000-4000-8000-000000000001') FROM public.notifications WHERE user_id = pg_temp.u(5) AND type = 'alteracao_pedido'), 'avisada uma vez, so da alteracao aberta');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.audit_logs WHERE entity_id = pg_temp.u(5)::text AND action = 'alteracao_pedido_aprovador' AND actor_id = pg_temp.u(1)), 'fica registrado quem indicou');

-- 6. o administrador tira; entrar de novo no sistema nao devolve
SELECT public.alteracao_pedido_aprovador_definir('financeiro', 'vai.chegar@previsto.local', false);
UPDATE auth.users SET email_confirmed_at = now(), last_sign_in_at = now() WHERE id = pg_temp.u(5);
SELECT pg_temp.exige(private.alteracao_pedido_areas_de(pg_temp.u(5)) = ARRAY['arte_final'], 'tirado continua tirado');

-- 7. a conta de quem cadastrou foi excluida antes de a pessoa chegar: ela aprova do mesmo jeito
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (pg_temp.u(8), 'admin.antigo@previsto.local', now());
DELETE FROM public.user_roles WHERE user_id = pg_temp.u(8);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(8), 'admin');
SELECT pg_temp.entra(8);
SELECT public.alteracao_pedido_aprovador_definir('compras', 'depois.do.admin@previsto.local', true);
SELECT pg_temp.entra(1);
DELETE FROM public.user_roles WHERE user_id = pg_temp.u(8);
DELETE FROM auth.users WHERE id = pg_temp.u(8);
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (pg_temp.u(9), 'depois.do.admin@previsto.local', now());
SELECT pg_temp.exige(private.alteracao_pedido_areas_de(pg_temp.u(9)) = ARRAY['compras'] AND pg_temp.lista() LIKE '%compras depois.do.admin@previsto.local true%', 'chega e aprova sem quem a cadastrou');

-- 8. falha neste cadastro nao impede a conta de nascer, e a pessoa continua prevista
SELECT public.alteracao_pedido_aprovador_definir('compras', 'azar@previsto.local', true);
ALTER TABLE public.alteracao_pedido_aprovador ADD CONSTRAINT quebra CHECK (user_id <> 'a6000000-0000-4000-8000-000000000007');
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (pg_temp.u(7), 'azar@previsto.local', now());
SELECT pg_temp.exige(EXISTS (SELECT 1 FROM auth.users WHERE id = pg_temp.u(7)) AND pg_temp.lista() LIKE '%compras azar@previsto.local false%', 'conta nasce mesmo com falha aqui');

SELECT pg_temp.exige(NOT has_table_privilege('authenticated', 'private.alteracao_pedido_aprovador_previsto', 'SELECT, INSERT, UPDATE, DELETE')
  AND NOT has_function_privilege('anon', 'public.alteracao_pedido_aprovador_definir(text, text, boolean)', 'EXECUTE'), 'cadastro fechado');
SELECT 'aprovador_previsto: OK' AS result;
ROLLBACK;
