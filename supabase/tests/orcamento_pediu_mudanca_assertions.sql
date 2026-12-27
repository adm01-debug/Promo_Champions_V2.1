-- pre-migration: SELECT (to_regclass('public.orcamento_mudanca') IS NOT NULL)::int
-- Asserções da migration 20270349000000 (cliente pediu mudança no orçamento).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/orcamento_pediu_mudanca_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.q(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('d8000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', pg_temp.u(n)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
$$;
CREATE FUNCTION pg_temp.recusa(q uuid, texto text, canal text, codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.orcamento_registrar_mudanca(q, texto, canal);
  RAISE EXCEPTION 'falhou: aceitou %', codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || codigo || ']%' THEN RAISE EXCEPTION 'falhou: esperava %, veio %', codigo, SQLERRM; END IF;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- 1 e 2: vendedores; 3: gerente
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'mud' || n || '@teste.local' FROM generate_series(1, 3) n;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'salesperson'), (pg_temp.u(3), 'manager') ON CONFLICT DO NOTHING;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) SELECT pg_temp.v(n), 'Vendedor ' || n, 'mud' || n || '@teste.local', pg_temp.u(n), true FROM generate_series(1, 2) n;
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by) SELECT pg_temp.q(n), 'Empresa', 'Canecas ' || n, 5000, 'draft', pg_temp.v(1) FROM generate_series(1, 2) n;
UPDATE public.quotes SET status = 'sent', sent_at = now() - interval '1 day' WHERE id = pg_temp.q(1);
INSERT INTO public.cadences (id, name) VALUES ('f8000000-0000-4000-8000-000000000001', 'Cadencia');
INSERT INTO public.prospect_cadences (id, cadence_id, quote_id, status) VALUES ('f8000000-0000-4000-8000-000000000002', 'f8000000-0000-4000-8000-000000000001', pg_temp.q(1), 'active');

SET LOCAL ROLE authenticated;
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa(pg_temp.q(1), 'quero azul', 'whatsapp', 'QUOTE_NOT_FOUND');
SELECT pg_temp.entra(1);
SELECT pg_temp.recusa(pg_temp.q(1), '  ', 'whatsapp', 'TEXTO_INVALIDO');
SELECT pg_temp.recusa(pg_temp.q(1), 'quero azul', 'carta', 'CANAL_INVALIDO');
SELECT pg_temp.recusa(pg_temp.q(2), 'quero azul', 'email', 'NAO_ENVIADO');
SELECT public.orcamento_registrar_mudanca(pg_temp.q(1), ' quero azul ', 'whatsapp') = public.orcamento_registrar_mudanca(pg_temp.q(1), 'quero azul', 'whatsapp') AS mesmo \gset
SELECT pg_temp.exige(:'mesmo'::boolean, 'o mesmo pedido, duas vezes, e um so');
SELECT pg_temp.exige((SELECT count(*) = 1 AND min(texto) = 'quero azul' FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1)), 'vendedor ve o pedido registrado');
SELECT pg_temp.entra(2);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_mudanca WHERE quote_id = pg_temp.q(1)), 'outro vendedor nao ve');
DO $$ BEGIN
  INSERT INTO public.orcamento_mudanca (quote_id, texto, canal) VALUES (pg_temp.q(1), 'por fora', 'email');
  RAISE EXCEPTION 'falhou: gravou por fora da funcao';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;

SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(t.salesperson_id = pg_temp.v(1) AND t.priority = 'high' AND t.status = 'pending' AND t.description = 'Empresa: quero azul')
  FROM public.tasks t JOIN public.orcamento_mudanca m ON m.task_id = t.id WHERE m.quote_id = pg_temp.q(1)), 'uma tarefa para o vendedor, com o texto do cliente');
SELECT pg_temp.exige((SELECT status = 'paused' AND paused_reason LIKE 'response_detected%' FROM public.prospect_cadences WHERE id = 'f8000000-0000-4000-8000-000000000002'), 'cadencia para');
SELECT pg_temp.exige((SELECT status = 'sent' FROM public.quotes WHERE id = pg_temp.q(1)), 'orcamento segue enviado');

-- enviado de novo: o mesmo texto vira pedido novo; a gerencia tambem registra
UPDATE public.orcamento_mudanca SET registrado_em = now() - interval '1 hour' WHERE quote_id = pg_temp.q(1);
UPDATE public.quotes SET sent_at = now() - interval '1 minute' WHERE id = pg_temp.q(1);
SELECT pg_temp.entra(3);
SELECT public.orcamento_registrar_mudanca(pg_temp.q(1), 'quero azul', 'telefone') IS NOT NULL;
SELECT pg_temp.exige((SELECT count(*) = 2 AND count(*) FILTER (WHERE m.registrado_em > q.sent_at) = 1 FROM public.orcamento_mudanca m JOIN public.quotes q ON q.id = m.quote_id WHERE m.quote_id = pg_temp.q(1)), 'reenvio fecha o pedido antigo e aceita outro');
SELECT 'orcamento_pediu_mudanca: OK' AS result;
ROLLBACK;
