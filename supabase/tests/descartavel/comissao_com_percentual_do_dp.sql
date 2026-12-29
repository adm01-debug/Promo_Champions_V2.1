-- SO EM BANCO DESCARTAVEL (cria vendas e eventos de teste). Nao entra no run-sql-tests.sh.
--   psql <url> -f supabase/schema.sql   (duas passadas: ha dependencia de ordem)
--   psql <url> -f supabase/migrations/20270337000000_comissao_unica_de_4_por_cento.sql
--   psql <url> -f supabase/migrations/20270338000000_comissao_com_percentual_do_dp.sql
--   psql <url> -f supabase/migrations/20270341000000_regras_do_pedido_moeda_encerramento_e_cobranca.sql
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

INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-0000000000d1', 'vend.dp@teste.local'), ('a0000000-0000-4000-8000-0000000000d9', 'adm.dp@teste.local');
INSERT INTO public.user_roles (user_id, role) VALUES ('a0000000-0000-4000-8000-0000000000d9', 'admin') ON CONFLICT DO NOTHING;
-- desde 20270369000000 o e-mail igual so sugere: quem liga e o administrador
CREATE FUNCTION pg_temp.liga(p_dp text, p_vendedor uuid, p_desfaz text DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-0000000000d9", "role": "authenticated"}', true), set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-0000000000d9', true);
  IF p_desfaz IS NOT NULL THEN PERFORM public.colaborador_dp_desfazer(p_desfaz, 'cadastro novo no DP'); END IF;
  PERFORM public.colaborador_dp_confirmar(p_dp, p_vendedor);
  PERFORM set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
END $$;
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
SELECT pg_temp.exige(pg_temp.taxa() = 4, 'e-mail igual nao liga sozinho');
SELECT pg_temp.liga('dp-1', 'b0000000-0000-4000-8000-0000000000d1');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5, 'percentual do DP');
SELECT pg_temp.exige(pg_temp.vende('c0000000-0000-4000-8000-0000000000d2') = 65, 'venda a 6,5%');
-- colaborador que nao vende e ignorado, sem erro
SELECT pg_temp.chega('colaborador.criado', 'dp', '{"dp_colaborador_id":"dp-9"}', '{"email_corporativo":"rh@teste.local"}');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.evento_inbox_erros), 'nenhum erro novo');

-- vigencia: futura nao vale hoje; encerrada volta ao padrao; vale a ultima palavra
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":9,"vigencia_inicio":"2099-01-01"}', now() - interval '1 day');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5 AND pg_temp.taxa('2099-01-01') = 9, 'percentual futuro so na data');
-- outra regra, temporaria: vale no periodo dela e depois volta a que segue aberta
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":3,"vigencia_inicio":"2026-05-01","vigencia_fim":"2026-06-30","origem":"cargo","regra_id":"R-temp"}', now() - interval '12 hours');
SELECT pg_temp.exige(pg_temp.taxa('2026-06-30') = 3 AND pg_temp.taxa('2026-07-01') = 6.5 AND pg_temp.taxa('2025-12-31') = 4, 'vigencias');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}', '{"percentual":140,"vigencia_inicio":"2026-01-01"}');
SELECT pg_temp.exige(pg_temp.taxa() = 6.5 AND (SELECT count(*) = 3 FROM public.evento_inbox_erros), 'percentual impossivel e recusado e registrado');

-- encerrar encerra: o aviso antigo da mesma regra nao volta a valer
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":7,"vigencia_inicio":"2026-08-01","origem":"pessoa","regra_id":"R-1"}', now() - interval '6 hours');
SELECT pg_temp.exige(pg_temp.taxa('2026-10-01') = 7, 'regra R-1 aberta');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":7,"vigencia_inicio":"2026-08-01","vigencia_fim":"2026-09-30","origem":"pessoa","regra_id":"R-1"}', now() - interval '5 hours');
SELECT pg_temp.exige(pg_temp.taxa('2026-09-30') = 7 AND pg_temp.taxa('2026-10-01') = 6.5, 'R-1 encerrada volta a regra anterior, nao a ela mesma');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":6.5,"vigencia_inicio":"2026-01-01","vigencia_fim":"2026-11-30","origem":"pessoa"}', now() - interval '4 hours');
SELECT pg_temp.exige(pg_temp.taxa('2026-11-30') = 6.5 AND pg_temp.taxa('2026-12-01') = 4, 'encerrada a ultima, vale o padrao');
-- encerramento so com a data do fim tambem encerra
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":8,"vigencia_inicio":"2026-12-01","origem":"pessoa","regra_id":"R-3"}', now() - interval '220 minutes');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"vigencia_fim":"2026-12-10","origem":"pessoa","regra_id":"R-3"}', now() - interval '200 minutes');
SELECT pg_temp.exige(pg_temp.taxa('2026-12-10') = 8 AND pg_temp.taxa('2026-12-11') = 4, 'encerramento sem percentual');
-- e vale igual quando chega antes da abertura
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-3"}',
  '{"vigencia_fim":"2026-06-30","origem":"pessoa","regra_id":"R-9"}', '2026-06-20');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-3"}',
  '{"percentual":8,"vigencia_inicio":"2026-01-01","origem":"pessoa","regra_id":"R-9"}', '2026-01-01');
-- avisos da mesma mudanca saem com o mesmo ocorrido_em: quem ordena e definido_em
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-3","dp_comissao_regra_id":"R-10"}',
  '{"percentual":10,"vigencia_inicio":"2027-07-01","origem":"pessoa","definido_em":"2026-12-26T18:00:00.000002Z"}', '2026-12-26T18:00:00Z');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-3","dp_comissao_regra_id":"R-11"}',
  '{"percentual":9,"vigencia_inicio":"2027-01-01","origem":"cargo","definido_em":"2026-12-26T18:00:00.000001Z"}', '2026-12-26T18:00:00Z');
INSERT INTO public.salespeople (id, name, email) VALUES ('b0000000-0000-4000-8000-0000000000d3', 'Vendedor DP 3', 'tres.dp@teste.local');
SELECT pg_temp.chega('colaborador.atualizado', 'dp', '{"dp_colaborador_id":"dp-3"}', '{"email_corporativo":"tres.dp@teste.local"}');
SELECT pg_temp.liga('dp-3', 'b0000000-0000-4000-8000-0000000000d3');
SELECT pg_temp.exige((SELECT array_agg(r.percentage ORDER BY d) = ARRAY[8.00, 4.00, 9.00, 10.00]
    FROM unnest(ARRAY['2026-06-30', '2026-07-01', '2027-06-30', '2027-07-01']::date[]) d,
         LATERAL private.fn_commission_rule_for('b0000000-0000-4000-8000-0000000000d3', NULL, 0, d) r), 'encerramento antes da abertura e ordem por definido_em');
-- cancelada (fim antes do inicio): nunca valeu
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":11,"vigencia_inicio":"2026-12-01","origem":"pessoa","regra_id":"R-2"}', now() - interval '3 hours');
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-1"}',
  '{"percentual":11,"vigencia_inicio":"2026-12-01","vigencia_fim":"2026-11-30","origem":"pessoa","regra_id":"R-2"}', now() - interval '2 hours');
SELECT pg_temp.exige(pg_temp.taxa('2026-12-15') = 4, 'regra cancelada nao vale');

-- troca de cadastro: colaborador novo no DP assume; aviso antigo atrasado nao desfaz
SELECT pg_temp.chega('comissao.percentual.definido', 'dp', '{"dp_colaborador_id":"dp-2"}',
  '{"percentual":5,"vigencia_inicio":"2026-01-01","origem":"cargo"}');
SELECT pg_temp.chega('colaborador.criado', 'dp', '{"dp_colaborador_id":"dp-2"}', '{"email_corporativo":"vend.dp@teste.local"}', now() + interval '1 hour');
SELECT pg_temp.chega('colaborador.atualizado', 'dp', '{"dp_colaborador_id":"dp-1"}', '{"email_corporativo":"vend.dp@teste.local"}', now() - interval '3 days');
SELECT pg_temp.liga('dp-2', 'b0000000-0000-4000-8000-0000000000d1', 'dp-1');
SELECT pg_temp.exige(pg_temp.taxa('2026-12-15') = 5, 'vale o cadastro mais novo do DP');
-- a mesma pessoa com dois cadastros de vendedor: os dois ligam
INSERT INTO public.salespeople (id, name, email) VALUES ('b0000000-0000-4000-8000-0000000000d2', 'Vendedor DP 2', 'outro.dp@teste.local');
SELECT pg_temp.chega('colaborador.atualizado', 'dp', '{"dp_colaborador_id":"dp-2"}', '{"email_corporativo":"outro.dp@teste.local"}', now() + interval '2 hours');
SELECT pg_temp.liga('dp-2', 'b0000000-0000-4000-8000-0000000000d2');
SELECT pg_temp.exige((SELECT percentage = 5 FROM private.fn_commission_rule_for('b0000000-0000-4000-8000-0000000000d2', NULL, 0, '2026-12-15')), 'segundo cadastro liga');
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.evento_inbox_erros), 'troca de cadastro sem erro');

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
