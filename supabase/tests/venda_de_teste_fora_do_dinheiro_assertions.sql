-- pre-migration: SELECT (to_regprocedure('private.venda_e_de_teste(uuid)') IS NOT NULL)::int
-- Asserções da migration 20270347000000 (venda de teste fora da comissão, do bônus, do XP, da meta e dos avisos).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/venda_de_teste_fora_do_dinheiro_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.v(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('b4000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.s(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e4000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '' ELSE json_build_object('sub', 'a4000000-0000-4000-8000-00000000000' || n, 'role', 'authenticated')::text END, true),
          set_config('request.jwt.claim.sub', CASE WHEN n IS NULL THEN '' ELSE 'a4000000-0000-4000-8000-00000000000' || n END, true);
END $$;

INSERT INTO auth.users (id, email) SELECT ('a4000000-0000-4000-8000-00000000000' || n)::uuid, 'vend' || n || '.dinheiro@teste.local' FROM generate_series(1, 2) n;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste) VALUES
  (pg_temp.v(1), 'Vendedora Um', 'vend1.dinheiro@teste.local', 'a4000000-0000-4000-8000-000000000001', true, false),
  (pg_temp.v(2), 'Conta de Teste', 'vend2.dinheiro@teste.local', 'a4000000-0000-4000-8000-000000000002', true, true);
INSERT INTO public.clients (id, name, eh_teste) VALUES ('c4000000-0000-4000-8000-000000000003', 'Cliente marcado', true);
INSERT INTO public.progressive_goals (salesperson_id) SELECT pg_temp.v(n) FROM generate_series(1, 2) n;
INSERT INTO public.webhooks (name, url, secret, events, is_active) VALUES ('t', 'https://exemplo.invalid/x', 'x', ARRAY['deal.created', 'deal.won', 'client.created'], true);

-- o XP so e concedido a quem esta autenticado: aqui, o servico
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.role', 'service_role', true);

-- 1: de verdade; 2: conta de teste; 3: cliente de teste; 4: sem vendedor, com o prefixo dos testes
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, client_id) VALUES
  (pg_temp.s(1), 'Empresa A', 'Caneca', 5000, 'completed', pg_temp.v(1), NULL),
  (pg_temp.s(2), 'Empresa B', 'Caneca', 5000, 'completed', pg_temp.v(2), NULL),
  (pg_temp.s(3), 'Empresa C', 'Caneca', 5000, 'completed', pg_temp.v(1), 'c4000000-0000-4000-8000-000000000003'),
  (pg_temp.s(4), 'E2E Validation', 'Caneca', 5000, 'completed', NULL, NULL);
SELECT pg_temp.exige((SELECT array_agg(eh_teste ORDER BY id) = ARRAY[false, true, true, true] FROM public.sales WHERE id IN (SELECT pg_temp.s(n) FROM generate_series(1, 4) n)), 'venda herda a marca');
SELECT pg_temp.exige((SELECT array_agg(sale_id) = ARRAY[pg_temp.s(1)] FROM public.commissions WHERE sale_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 4) n)), 'so a venda de verdade gera comissao');
SELECT pg_temp.exige((SELECT array_agg(source_id) = ARRAY[pg_temp.s(1)::text] FROM public.xp_history WHERE source_type = 'sale' AND source_id IN (SELECT pg_temp.s(n)::text FROM generate_series(1, 4) n)), 'so a venda de verdade gera XP');
SELECT pg_temp.exige((SELECT array_agg(sale_id) = ARRAY[pg_temp.s(1)] FROM private.progressive_goal_sales WHERE sale_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 4) n)), 'so a venda de verdade entra na meta');
SELECT pg_temp.exige((SELECT array_agg(DISTINCT source_id) = ARRAY[pg_temp.s(1)] FROM public.webhook_outbox WHERE source_table = 'sales' AND source_id IN (SELECT pg_temp.s(n) FROM generate_series(1, 4) n)), 'aviso externo so da venda de verdade');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.webhook_outbox WHERE source_id = 'c4000000-0000-4000-8000-000000000003'), 'cliente de teste nao vai para outro sistema');

-- conta de teste nao recebe comissao nem por outro caminho
INSERT INTO public.commissions (sale_id, salesperson_id, base_amount, percentage, commission_amount, status) VALUES (pg_temp.s(1), pg_temp.v(2), 1, 1, 1, 'pending');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.commissions WHERE salesperson_id = pg_temp.v(2)), 'conta de teste nao recebe comissao');

-- venda ganha que passa para vendedor de verdade: comissao e meta entram; volta: ficam marcadas e nao fecham
UPDATE public.sales SET salesperson_id = pg_temp.v(1) WHERE id = pg_temp.s(2);
SELECT pg_temp.exige((SELECT NOT eh_teste FROM public.sales WHERE id = pg_temp.s(2)) AND (SELECT count(*) = 1 AND NOT bool_or(eh_teste) FROM public.commissions WHERE sale_id = pg_temp.s(2) AND salesperson_id = pg_temp.v(1)), 'virou de verdade: recebe a comissao');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.progressive_goal_sales WHERE sale_id = pg_temp.s(2) AND amount = 5000), 'virou de verdade: entra na meta');

-- com fechador e SDR: a mesma venda paga as mesmas pessoas, nasca de verdade (6) ou deixe de ser teste (7)
INSERT INTO public.salespeople (id, name, email, is_active, eh_teste) VALUES
  (pg_temp.v(3), 'Fechador', 'fecha.dinheiro@teste.local', true, false), (pg_temp.v(4), 'SDR', 'sdr.dinheiro@teste.local', true, false);
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closer_id, sdr_id, is_first_sale) VALUES
  (pg_temp.s(6), 'Empresa F', 'Caneca', 7000, 'completed', pg_temp.v(1), pg_temp.v(3), pg_temp.v(4), true);
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, closer_id, sdr_id, is_first_sale, client_id) VALUES
  (pg_temp.s(7), 'Empresa F', 'Caneca', 7000, 'completed', pg_temp.v(1), pg_temp.v(3), pg_temp.v(4), true, 'c4000000-0000-4000-8000-000000000003');
INSERT INTO public.quotes (id, client_name, title, total_value, status, created_by, client_id, sale_id) VALUES
  (pg_temp.s(7), 'Empresa F', 't', 7000, 'draft', pg_temp.v(1), 'c4000000-0000-4000-8000-000000000003', pg_temp.s(7));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.commissions WHERE sale_id = pg_temp.s(7)), 'enquanto e teste, ninguem recebe');
-- a venda e corrigida antes do orcamento dela
UPDATE public.sales SET client_id = NULL WHERE id = pg_temp.s(7);
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.commissions WHERE sale_id = pg_temp.s(6) AND salesperson_id IN (pg_temp.v(3), pg_temp.v(4)))
  AND (SELECT jsonb_agg(jsonb_build_array(c.salesperson_id, c.percentage, c.commission_amount, c.status, c.is_first_sale) ORDER BY c.salesperson_id) FROM public.commissions c WHERE c.sale_id = pg_temp.s(6))
    = (SELECT jsonb_agg(jsonb_build_array(c.salesperson_id, c.percentage, c.commission_amount, c.status, c.is_first_sale) ORDER BY c.salesperson_id) FROM public.commissions c WHERE c.sale_id = pg_temp.s(7) AND NOT c.eh_teste), 'deixou de ser teste: fechador e SDR recebem como na venda normal');

UPDATE public.sales SET client_id = 'c4000000-0000-4000-8000-000000000003' WHERE id = pg_temp.s(2);
SELECT pg_temp.exige((SELECT bool_and(eh_teste) FROM public.commissions WHERE sale_id = pg_temp.s(2)), 'comissao acompanha a marca da venda');
SELECT pg_temp.exige((SELECT amount = 0 FROM private.progressive_goal_sales WHERE sale_id = pg_temp.s(2)), 'virou teste: sai da meta');
DO $$
DECLARE st text;
BEGIN
  FOREACH st IN ARRAY ARRAY['approved', 'paid'] LOOP
    BEGIN
      UPDATE public.commissions SET status = st WHERE sale_id = pg_temp.s(2);
      RAISE EXCEPTION 'falhou: comissao de teste foi para %', st;
    EXCEPTION WHEN check_violation THEN NULL;
    END;
  END LOOP;
END $$;
SELECT pg_temp.exige((SELECT private.fn_comissao_motivo_de_nao_firmar(id) = 'comissao_de_teste' FROM public.commissions WHERE sale_id = pg_temp.s(2)), 'rotina diaria nao firma comissao de teste');
UPDATE public.commissions SET status = 'approved' WHERE sale_id = pg_temp.s(1);
SELECT pg_temp.exige((SELECT status = 'approved' FROM public.commissions WHERE sale_id = pg_temp.s(1)), 'comissao de verdade segue aprovando');

-- venda antiga com comissao da conta de teste: a do vendedor de verdade nasce, a antiga fica marcada
ALTER TABLE public.commissions DISABLE TRIGGER trg_commissions_de_teste;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id) VALUES (pg_temp.s(8), 'Empresa H', 'Caneca', 100, 'completed', pg_temp.v(2));
UPDATE public.commissions SET eh_teste = true WHERE sale_id = pg_temp.s(8);
ALTER TABLE public.commissions ENABLE TRIGGER trg_commissions_de_teste;
UPDATE public.sales SET salesperson_id = pg_temp.v(3) WHERE id = pg_temp.s(8);
SELECT pg_temp.exige((SELECT array_agg(right(salesperson_id::text, 1) || eh_teste ORDER BY salesperson_id) = ARRAY['2true', '3false'] FROM public.commissions WHERE sale_id = pg_temp.s(8)), 'comissao da conta de teste nao impede a de verdade');

-- bonus: conta de teste nao ganha; vendedora so conta o que e de verdade (19.000 de 29.000)
INSERT INTO public.commission_bonuses (id, name, bonus_type, bonus_amount, bonus_kind, is_active, trigger_condition) VALUES
  ('f4000000-0000-4000-8000-000000000001', 'Marco alto', 'milestone', 100, 'fixed', true, '{"milestone_amount": 25000}'),
  ('f4000000-0000-4000-8000-000000000002', 'Percentual', 'milestone', 10, 'percentage', true, '{"milestone_amount": 1000}');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige(public.award_bonus_if_eligible('f4000000-0000-4000-8000-000000000001', 0, 'fixed') IS NULL, 'venda de teste nao completa o marco');
SELECT pg_temp.exige(public.award_bonus_if_eligible('f4000000-0000-4000-8000-000000000002', 0, 'percentage') IS NOT NULL, 'venda de verdade completa o marco');
SELECT pg_temp.exige((SELECT base_amount = 19000 AND computed_amount = 1900 FROM public.commission_bonus_awards WHERE bonus_id = 'f4000000-0000-4000-8000-000000000002'), 'bonus percentual so sobre venda de verdade');
SELECT pg_temp.entra(2);
SELECT pg_temp.exige(public.award_bonus_if_eligible('f4000000-0000-4000-8000-000000000002', 0, 'percentage') IS NULL, 'conta de teste nao ganha bonus');

-- quem esta logado nao escolhe a marca
SELECT pg_temp.entra(1), set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, eh_teste) VALUES (pg_temp.s(5), 'Empresa E', 'Caneca', 10, 'pending', pg_temp.v(1), true);
SELECT pg_temp.exige((SELECT NOT eh_teste FROM public.sales WHERE id = pg_temp.s(5)), 'vendedora nao marca a propria venda como teste');
RESET ROLE;
SELECT pg_temp.entra(NULL);

-- indicadores para a Promo 360 nao leem o que e de teste
SELECT pg_temp.exige((SELECT prosrc LIKE '%cm.eh_teste = false%' AND prosrc LIKE '%s.id = g.salesperson_id AND s.eh_teste%'
    FROM pg_proc WHERE proname = 'indicadores_360_champions' AND prosrc LIKE '%P02.F6.I06%'), 'indicadores filtram comissao e meta');
-- a marcacao do que ja existe nao deixou gatilho desligado
SELECT pg_temp.exige((SELECT bool_and(t.tgenabled = 'O') FROM pg_trigger t WHERE t.tgrelid IN ('public.quotes'::regclass, 'public.orders'::regclass, 'public.commissions'::regclass) AND NOT t.tgisinternal), 'gatilhos ligados');
SELECT 'venda_de_teste_fora_do_dinheiro: OK' AS result;
ROLLBACK;
