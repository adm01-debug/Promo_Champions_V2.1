-- SO EM BANCO DESCARTAVEL (cria vendas e eventos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270337000000_comissao_unica_de_4_por_cento.sql
--   psql <url> -f supabase/migrations/20270338000000_comissao_com_percentual_do_dp.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/comissao_com_percentual_do_dp.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.chega(p_tipo text, p_origem text, p_ids jsonb, p_dados jsonb, p_quando timestamptz DEFAULT now())
RETURNS uuid LANGUAGE sql AS $$
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  VALUES (gen_random_uuid(), p_tipo, p_origem, p_quando, p_ids, p_dados) RETURNING evento_id $$;
CREATE FUNCTION pg_temp.taxa(p_data date DEFAULT NULL) RETURNS numeric LANGUAGE sql AS $$
  SELECT percentage FROM private.fn_commission_rule_for('b0000000-0000-4000-8000-0000000000d1', NULL, 0, p_data) $$;
CREATE FUNCTION pg_temp.vende(p_id uuid) RETURNS numeric LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id)
  VALUES (p_id, 'C', 'P', 1000, 'proposal', 'b0000000-0000-4000-8000-0000000000d1');
  UPDATE public.sales SET status = 'won', closed_at = now() WHERE id = p_id;
  RETURN (SELECT commission_amount FROM public.commissions WHERE sale_id = p_id);
END $$;

INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-0000000000d1', 'vend.dp@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id, commission_rate) VALUES
  ('b0000000-0000-4000-8000-0000000000d1', 'Vendedor DP', 'a0000000-0000-4000-8000-0000000000d1', 12);

SELECT pg_temp.exige(pg_temp.taxa() = 4, 'sem nada do DP vale o padrao, nao o cadastro');
SELECT pg_temp.exige(pg_temp.vende('c0000000-0000-4000-8000-0000000000d1') = 40, 'venda a 4%');

-- percentual pode chegar antes do vinculo: fica guardado e passa a valer
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":6.5,"vigencia_inicio":"2026-01-01","vigencia_fim":null,"origem":"pessoa"}', now() - interval '2 days');
SELECT pg_temp.exige(pg_temp.taxa() = 4, 'sem vinculo segue o padrao');
-- outro sistema nao liga nem define
SELECT pg_temp.chega('colaborador.atualizado', 'singu', '{"dp_colaborador_id":"dp-1"}', '{"email_corporativo":"vend.dp@teste.local"}');
SELECT pg_temp.chega('comissao.percentual.definido', 'singu', '{"dp_colaborador_id":"dp-1"}', '{"percentual":90,"vigencia_inicio":"2026-01-01"}');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.evento_inbox_erros WHERE erro LIKE 'origem_nao_e_dono%'), 'origem errada vira erro registrado');
SELECT pg_temp.chega('colaborador.atualizado', 'dp', '{"dp_colaborador_id":"dp-1"}', '{"email_corporativo":" Vend.DP@teste.local "}');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5, 'percentual do DP');
SELECT pg_temp.exige(pg_temp.vende('c0000000-0000-4000-8000-0000000000d2') = 65, 'venda a 6,5%');
-- colaborador que nao vende e ignorado, sem erro
SELECT pg_temp.chega('colaborador.criado', 'dp', '{"dp_colaborador_id":"dp-9"}', '{"email_corporativo":"rh@teste.local"}');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.evento_inbox_erros), 'nenhum erro novo');

-- vigencia: futura nao vale hoje; encerrada volta ao padrao; vale a ultima palavra
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":9,"vigencia_inicio":"2099-01-01"}', now() - interval '1 day');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5 AND pg_temp.taxa('2099-01-01') = 9, 'percentual futuro so na data');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":3,"vigencia_inicio":"2026-01-01","vigencia_fim":"2026-06-30"}');
SELECT pg_temp.exige(pg_temp.taxa('2026-06-30') = 3 AND pg_temp.taxa('2026-07-01') = 6.5 AND pg_temp.taxa('2025-12-31') = 4, 'vigencias');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}', '{"percentual":140,"vigencia_inicio":"2026-01-01"}');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5 AND (SELECT count(*) = 3 FROM public.evento_inbox_erros), 'percentual impossivel e recusado e registrado');

-- comissao aprovada nao muda de percentual quando a venda e refechada
UPDATE public.commissions SET status = 'approved' WHERE sale_id = 'c0000000-0000-4000-8000-0000000000d1';
UPDATE public.sales SET status = 'proposal' WHERE id = 'c0000000-0000-4000-8000-0000000000d1';
UPDATE public.sales SET status = 'won', closed_at = now() WHERE id = 'c0000000-0000-4000-8000-0000000000d1';
SELECT pg_temp.exige((SELECT percentage = 4 FROM public.commissions WHERE sale_id = 'c0000000-0000-4000-8000-0000000000d1'), 'aprovada mantem 4%');

SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM 1 FROM private.comissao_percentual_dp;
  RAISE EXCEPTION 'usuario logado leu os percentuais';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;
ROLLBACK;
\echo 'comissao_com_percentual_do_dp: ok'
