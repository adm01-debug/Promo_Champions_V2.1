-- pre-migration: SELECT (to_regprocedure('public.aplicar_modo_fiscal(uuid, text, integer, text)') IS NOT NULL)::int
-- Asserções da migration 20270352000000 (sinal e modo fiscal definidos pelo Financeiro).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/sinal_e_modo_fiscal_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e7000000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(p uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', p, 'role', 'authenticated')::text END, true),
          set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true),
          set_config('request.jwt.claim.role', CASE WHEN p IS NULL THEN 'service_role' ELSE 'authenticated' END, true);
END $$;
-- o que o pedido guarda: sinal %, sinal R$, modo, versao, motivo, recusa
CREATE FUNCTION pg_temp.ve(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', COALESCE(trim_scale(sinal_percentual)::text, '-'), COALESCE(trim_scale(sinal_valor)::text, '-'), COALESCE(modo_fiscal, '-'),
                   COALESCE(modo_fiscal_versao::text, '-'), COALESCE(modo_fiscal_motivo, '-'), COALESCE(credit_refusal_reason, '-'))
    FROM public.orders WHERE id = pg_temp.o(n) $$;

INSERT INTO auth.users (id, email) VALUES ('a7000000-0000-4000-8000-000000000001', 'v.fiscal@teste.local'), ('a7000000-0000-4000-8000-000000000002', 'g.fiscal@teste.local');
DELETE FROM public.user_roles WHERE user_id::text LIKE 'a7000000%';
INSERT INTO public.user_roles (user_id, role) VALUES ('a7000000-0000-4000-8000-000000000001', 'salesperson'), ('a7000000-0000-4000-8000-000000000002', 'admin');
DELETE FROM public.salespeople WHERE auth_user_id::text LIKE 'a7000000%';
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES ('b7000000-0000-4000-8000-000000000001', 'Vendedor', 'v.fiscal@teste.local', 'a7000000-0000-4000-8000-000000000001', true);
SELECT pg_temp.entra(NULL);
INSERT INTO public.orders (id, order_number, status, total, salesperson_id, sinal_percentual, modo_fiscal, modo_fiscal_versao)
SELECT pg_temp.o(n), 'F-' || n, 'pending', 1000, 'b7000000-0000-4000-8000-000000000001', 90, 'venda_na_saida', 9 FROM generate_series(1, 6) n;
SELECT pg_temp.exige((SELECT bool_and(pg_temp.ve(n) = '-|-|-|-|-|-') FROM generate_series(1, 6) n), 'quem cria o pedido nao define as condicoes');
SELECT pg_temp.exige((SELECT bool_and(credit_status = 'aguardando_credito') FROM public.orders WHERE order_number LIKE 'F-_'), 'todos esperam o credito');

-- 1. decisao completa, no formato antigo (cinco campos) e reprovada
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(1), p_decisao => 'aprovado', p_limite => 5000, p_parcelas => 3, p_parecer => 'ok',
  p_sinal_percentual => 50, p_sinal_valor => 500, p_modo_fiscal => 'remessa_e_venda_apos_entrega', p_modo_fiscal_versao => 1);
SELECT pg_temp.exige(pg_temp.ve(1) = '50|500|remessa_e_venda_apos_entrega|1|-|-', 'aprovado guarda tudo: ' || pg_temp.ve(1));
SELECT pg_temp.exige((SELECT description LIKE '%sinal de 50%remessa agora%' FROM public.order_status_events WHERE order_id = pg_temp.o(1) AND status = 'credito_aprovado'), 'historico conta o sinal e o modo');
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(2), p_decisao => 'aprovado', p_limite => NULL, p_parcelas => NULL, p_parecer => NULL);
SELECT pg_temp.exige(pg_temp.ve(2) = '-|-|-|-|-|-' AND (SELECT credit_status = 'aprovado' FROM public.orders WHERE id = pg_temp.o(2)), 'formato antigo continua valendo');
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(3), p_decisao => 'reprovado', p_parecer => 'margem baixa', p_sinal_percentual => 50, p_modo_fiscal => 'venda_na_saida', p_motivo_recusa => 'margem');
SELECT pg_temp.exige(pg_temp.ve(3) = '-|-|-|-|-|margem', 'reprovado guarda so o motivo: ' || pg_temp.ve(3));

-- 2. a segunda copia da decisao completa a primeira e nao troca o que ja existe
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(2), p_decisao => 'aprovado', p_sinal_percentual => 30, p_modo_fiscal => 'venda_na_saida');
SELECT pg_temp.exige(pg_temp.ve(2) = '30|-|venda_na_saida|1|-|-', 'segunda copia completa: ' || pg_temp.ve(2));
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(2), p_decisao => 'aprovado', p_sinal_percentual => 99, p_sinal_valor => 300, p_modo_fiscal => 'remessa_e_venda_apos_entrega', p_modo_fiscal_versao => 5);
SELECT pg_temp.exige(pg_temp.ve(2) = '30|300|venda_na_saida|1|-|-', 'completa so o que faltava: ' || pg_temp.ve(2));
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(1), p_decisao => 'aprovado', p_sinal_percentual => 10, p_modo_fiscal => 'venda_na_saida', p_modo_fiscal_versao => 7);
SELECT pg_temp.exige(pg_temp.ve(1) = '50|500|remessa_e_venda_apos_entrega|1|-|-', 'segunda copia nao troca');
SELECT public.aplicar_decisao_credito(p_order_id => pg_temp.o(3), p_decisao => 'aprovado', p_sinal_percentual => 10);
SELECT pg_temp.exige(pg_temp.ve(3) = '-|-|-|-|-|margem', 'reprovado nao recebe condicao');

-- 3. mudanca posterior: vale uma vez, avisa o vendedor uma vez, versao antiga nao volta
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(1), 'venda_na_saida', 2, '  cliente pediu nota unica ')->>'status' = 'aplicado', 'mudanca aplicada');
SELECT pg_temp.exige(pg_temp.ve(1) = '50|500|venda_na_saida|2|cliente pediu nota unica|-', 'mudanca guardada: ' || pg_temp.ve(1));
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(1), 'venda_na_saida', 2, 'cliente pediu nota unica')->>'status' = 'versao_ja_aplicada'
  AND public.aplicar_modo_fiscal(pg_temp.o(1), 'remessa_e_venda_apos_entrega', 1, 'aviso atrasado')->>'status' = 'versao_ja_aplicada', 'repetido e atrasado nao mudam');
SELECT pg_temp.exige(pg_temp.ve(1) LIKE '%|venda_na_saida|2|%', 'continua a versao 2');
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(user_id = 'a7000000-0000-4000-8000-000000000001' AND message LIKE '%nota de venda na saida%cliente pediu%')
  FROM public.notifications WHERE type = 'modo_fiscal_alterado' AND metadata->>'order_id' = pg_temp.o(1)::text), 'vendedor avisado uma vez');

-- 4. recusas com motivo, e nada muda
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(9), 'venda_na_saida', 2, 'x')->>'status' = 'pedido_nao_encontrado', 'pedido desconhecido');
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(4), 'venda_na_saida', 2, 'x')->>'motivo' LIKE '%credito aprovado%' AND pg_temp.ve(4) = '-|-|-|-|-|-', 'sem credito aprovado');
UPDATE public.orders SET status = 'cancelled' WHERE id = pg_temp.o(2);
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(2), 'remessa_e_venda_apos_entrega', 2, 'x')->>'motivo' LIKE '%cancelado%' AND pg_temp.ve(2) LIKE '%|venda_na_saida|1|%', 'cancelado');
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) VALUES ('f7000000-0000-4000-8000-000000000001', 'nf.autorizada', 'finance', '{}', '{}', now());
INSERT INTO public.pedido_fato (evento_id, order_id, tipo, etapa, titulo, ocorrido_em) VALUES ('f7000000-0000-4000-8000-000000000001', pg_temp.o(1), 'nf.autorizada', 'faturado', 'Nota fiscal 1 autorizada', now());
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(1), 'remessa_e_venda_apos_entrega', 3, 'x')->>'motivo' LIKE '%nota fiscal%emitida%' AND pg_temp.ve(1) LIKE '%|venda_na_saida|2|%', 'nota emitida');
SELECT pg_temp.exige(public.aplicar_modo_fiscal(pg_temp.o(1), 'venda_na_saida', 2, 'x')->>'status' = 'versao_ja_aplicada', 'repeticao do aplicado nao vira recusa');
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT * FROM (VALUES ('modo_novo', 2, 'x'), ('venda_na_saida', 0, 'x'), ('venda_na_saida', NULL, 'x'), ('venda_na_saida', 2, '  ')) AS v(modo, versao, motivo) LOOP
    BEGIN
      PERFORM public.aplicar_modo_fiscal(pg_temp.o(1), c.modo, c.versao, c.motivo);
      RAISE EXCEPTION 'falhou: aceitou % % %', c.modo, c.versao, c.motivo;
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
  END LOOP;
END $$;

-- pelo barramento, a mesma decisao: sinal e modo entram, sem versao vale 1
INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) VALUES
  ('f7000000-0000-4000-8000-000000000002', 'credito.decidido', 'finance', jsonb_build_object('champions_pedido_id', pg_temp.o(5)),
   '{"decisao": "aprovado", "decidido_em": "2026-12-27T12:00:00Z", "limite_aprovado": 900, "sinal_percentual": 40, "modo_fiscal": "venda_na_saida"}', now()),
  ('f7000000-0000-4000-8000-000000000003', 'credito.decidido', 'finance', jsonb_build_object('champions_pedido_id', pg_temp.o(6)),
   '{"decisao": "reprovado", "decidido_em": "2026-12-27T12:00:00Z", "motivo_codigo": "credito"}', now());
SELECT private.pedido_tratar_retorno('f7000000-0000-4000-8000-000000000002'), private.pedido_tratar_retorno('f7000000-0000-4000-8000-000000000003');
SELECT pg_temp.exige(pg_temp.ve(5) = '40|-|venda_na_saida|1|-|-' AND pg_temp.ve(6) = '-|-|-|-|-|credito', 'barramento: ' || pg_temp.ve(5) || ' e ' || pg_temp.ve(6));

-- 5. quem esta logado, mesmo administrador, nao muda; e nao chama as funcoes
SELECT pg_temp.entra('a7000000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
UPDATE public.orders SET sinal_percentual = 0, sinal_valor = 0, modo_fiscal = 'remessa_e_venda_apos_entrega', modo_fiscal_versao = 99, notes = 'nota do admin' WHERE id = pg_temp.o(1);
RESET ROLE;
SELECT pg_temp.exige(pg_temp.ve(1) = '50|500|venda_na_saida|2|cliente pediu nota unica|-' AND (SELECT notes = 'nota do admin' FROM public.orders WHERE id = pg_temp.o(1)), 'administrador nao muda as condicoes, e o resto grava');
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'public.aplicar_modo_fiscal(uuid, text, integer, text)', 'EXECUTE')
  AND NOT has_function_privilege('authenticated', 'public.aplicar_decisao_credito(uuid, text, numeric, integer, text, numeric, numeric, text, integer, text)', 'EXECUTE')
  AND has_function_privilege('service_role', 'public.aplicar_modo_fiscal(uuid, text, integer, text)', 'EXECUTE')
  AND to_regprocedure('public.aplicar_decisao_credito(uuid, text, numeric, integer, text)') IS NULL, 'so o servico chama, e so existe uma versao');
SELECT 'sinal_e_modo_fiscal: OK' AS result;
ROLLBACK;
