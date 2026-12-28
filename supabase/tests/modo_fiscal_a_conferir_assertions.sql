-- pre-migration: SELECT (to_regprocedure('private.modo_fiscal_pedir_conferencia(uuid, text)') IS NOT NULL)::int
-- Asserções da migration 20270354000000 (modo fiscal desconhecido fica a conferir, e o crédito segue).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/modo_fiscal_a_conferir_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9200000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e9200000-0000-4000-8000-00000000000' || n)::uuid $$;
-- credito | sinal | modo | a conferir | motivo da recusa
CREATE FUNCTION pg_temp.ve(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', credit_status, COALESCE(trim_scale(sinal_percentual)::text, '-'), COALESCE(modo_fiscal, '-'), COALESCE(modo_fiscal_a_conferir, '-'), COALESCE(credit_refusal_reason, '-'))
    FROM public.orders WHERE id = pg_temp.o(n) $$;
CREATE FUNCTION pg_temp.avisados(n int) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(right(user_id::text, 1), ',' ORDER BY user_id), '') FROM public.notifications
   WHERE type = 'modo_fiscal_a_conferir' AND metadata->>'order_id' = pg_temp.o(n)::text $$;

INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'u' || n || '.conferir@teste.local' FROM generate_series(1, 2) n;
DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'admin'), (pg_temp.u(2), 'salesperson');
DELETE FROM public.alteracao_pedido_aprovador;
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
INSERT INTO public.orders (id, order_number, status, total, modo_fiscal_a_conferir) SELECT pg_temp.o(n), 'K-' || n, 'pending', 1000, 'x' FROM generate_series(1, 6) n;
ALTER TABLE public.order_items DISABLE TRIGGER USER;
INSERT INTO public.order_items (order_id, product_name, quantity, unit_price) VALUES (pg_temp.o(1), 'Caneca', 1, 1000);
ALTER TABLE public.order_items ENABLE TRIGGER USER;
SELECT pg_temp.exige((SELECT bool_and(pg_temp.ve(n) = 'aguardando_credito|-|-|-|-') FROM generate_series(1, 6) n), 'quem cria o pedido nao grava o a conferir');

-- 1. valor desconhecido: o credito e o sinal entram, Compras recebe, e alguem confere
SELECT pg_temp.exige(public.aplicar_decisao_credito(p_order_id => pg_temp.o(1), p_decisao => 'aprovado', p_sinal_percentual => 30, p_modo_fiscal => ' modo_de_2027 ', p_modo_fiscal_versao => 4)
  @> '{"status": "aplicado", "itens_supply": 1, "modo_fiscal_a_conferir": true}'::jsonb, 'a resposta diz que ficou a conferir');
SELECT pg_temp.exige(pg_temp.ve(1) = 'aprovado|30|-|modo_de_2027|-' AND (SELECT modo_fiscal_versao IS NULL FROM public.orders WHERE id = pg_temp.o(1)), 'credito segue: ' || pg_temp.ve(1));
SELECT pg_temp.exige(pg_temp.avisados(1) = '1', 'sem Financeiro cadastrado, o administrador confere');
INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo) VALUES ('financeiro', pg_temp.u(2), true);

-- 2. pelo barramento, a mesma coisa; e o aviso vai para o Financeiro
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) VALUES
  ('f9200000-0000-4000-8000-000000000001', 'credito.decidido', 'finance', jsonb_build_object('champions_pedido_id', pg_temp.o(2)),
   '{"decisao": "aprovado", "decidido_em": "2026-12-27T12:00:00Z", "modo_fiscal": "outro_modo"}', now());
SELECT private.pedido_tratar_retorno('f9200000-0000-4000-8000-000000000001');
SELECT pg_temp.exige(pg_temp.ve(2) = 'aprovado|-|-|outro_modo|-' AND pg_temp.avisados(2) = '2', 'barramento: ' || pg_temp.ve(2) || ' avisou ' || pg_temp.avisados(2));

-- 3. modo conhecido, vazio ou recusa: nada a conferir, ninguem avisado
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(3), p_decisao => 'aprovado', p_modo_fiscal => 'venda_na_saida'),
       public.aplicar_decisao_credito(p_order_id => pg_temp.o(4), p_decisao => 'aprovado', p_modo_fiscal => '  '),
       public.aplicar_decisao_credito(p_order_id => pg_temp.o(5), p_decisao => 'reprovado', p_modo_fiscal => 'outro_modo');
SELECT pg_temp.exige(pg_temp.ve(3) = 'aprovado|-|venda_na_saida|-|-' AND pg_temp.ve(4) = 'aprovado|-|-|-|-' AND pg_temp.ve(5) = 'reprovado|-|-|-|-'
  AND pg_temp.avisados(3) || pg_temp.avisados(4) || pg_temp.avisados(5) = '', 'sem conferencia a toa');

-- 4. o Financeiro define um modo conhecido: o a conferir some, pela mudanca ou pela segunda copia
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(1), 'venda_na_saida', 5, 'conferido')->>'status' = 'aplicado' AND pg_temp.ve(1) = 'aprovado|30|venda_na_saida|-|-', 'mudanca encerra: ' || pg_temp.ve(1));
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(2), p_decisao => 'aprovado', p_sinal_percentual => 40, p_modo_fiscal => 'mais_um');
SELECT pg_temp.exige(pg_temp.ve(2) = 'aprovado|40|-|outro_modo|-', 'segunda copia tambem desconhecida nao apaga o que estava a conferir');
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(2), p_decisao => 'aprovado', p_modo_fiscal => 'remessa_e_venda_apos_entrega');
SELECT pg_temp.exige(pg_temp.ve(2) = 'aprovado|40|remessa_e_venda_apos_entrega|-|-', 'segunda copia encerra: ' || pg_temp.ve(2));

-- 5. recusa sem motivo: a segunda copia completa, e nao troca
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(5), p_decisao => 'reprovado', p_motivo_recusa => 'margem');
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(5), p_decisao => 'reprovado', p_motivo_recusa => 'outro');
SELECT pg_temp.exige(pg_temp.ve(5) = 'reprovado|-|-|-|margem', 'motivo completado uma vez: ' || pg_temp.ve(5));

-- 6. o administrador logado nao apaga o a conferir
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(6), p_decisao => 'aprovado', p_modo_fiscal => 'x9');
SELECT set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(1), 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', pg_temp.u(1)::text, true), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
UPDATE public.orders SET modo_fiscal_a_conferir = NULL WHERE id = pg_temp.o(6);
RESET ROLE;
SELECT pg_temp.exige(pg_temp.ve(6) = 'aprovado|-|-|x9|-', 'so o Financeiro encerra');
SELECT 'modo_fiscal_a_conferir: OK' AS result;
ROLLBACK;
