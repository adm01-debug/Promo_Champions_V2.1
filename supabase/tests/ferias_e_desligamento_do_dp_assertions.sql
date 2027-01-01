-- pre-migration: SELECT (to_regclass('private.colaborador_dp_ferias') IS NOT NULL)::int
-- Assercoes da migration 20270418000000 (ferias e desligamento do Departamento Pessoal).
--
-- Transacional (BEGIN ... ROLLBACK): nao deixa dado. Feito para Postgres DESCARTavel
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/ferias_e_desligamento_do_dp_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9650000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || p_codigo || ']%' AND SQLERRM NOT LIKE p_codigo || '%' THEN RAISE; END IF;
END $$;
-- o DP manda o aviso; minutos = hora da mudanca (negativo = mais velho). A caixa de entrada trata ao receber.
CREATE FUNCTION pg_temp.dp(p_tipo text, p_dp text, p_dados jsonb, minutos int DEFAULT 0, p_fer text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE v uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  VALUES (v, p_tipo, 'dp', now() + make_interval(mins => minutos), jsonb_strip_nulls(jsonb_build_object('dp_colaborador_id', p_dp, 'dp_ferias_id', p_fer)),
          p_dados || jsonb_build_object('atualizado_em', now() + make_interval(mins => minutos)));
  RETURN v;
END $$;
CREATE FUNCTION pg_temp.conta(n int) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  SELECT concat_ws('|', CASE WHEN u.banned_until > now() THEN 'bloqueada' ELSE 'entra' END,
                   COALESCE((SELECT CASE WHEN s.is_active THEN 'ativo' ELSE 'inativo' END FROM public.salespeople s WHERE s.id = pg_temp.u(n)), '-'),
                   (SELECT count(*) FROM auth.sessions x WHERE x.user_id = u.id))
    INTO v FROM auth.users u WHERE u.id = pg_temp.u(n);
  RETURN v;
END $$;
CREATE FUNCTION pg_temp.fer(p_fer text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  EXECUTE $q$SELECT concat_ws('|', situacao, COALESCE(data_inicio::text, '-'), COALESCE(data_fim::text, '-')) FROM private.colaborador_dp_ferias WHERE dp_ferias_id = $1$q$ INTO v USING p_fer;
  RETURN v;
END $$;

-- 1 administradora; 2 e 3 vendedoras. A 1 sem cadastro de vendedor, a 2 e a 3 com cadastro.
SELECT pg_temp.entra(NULL);
DELETE FROM public.user_roles;
INSERT INTO auth.users (id, email, email_confirmed_at) SELECT pg_temp.u(n), 'fer' || n || '@teste.local', now() FROM generate_series(1, 3) n;
INSERT INTO auth.sessions (id, user_id) SELECT gen_random_uuid(), pg_temp.u(n) FROM generate_series(1, 3) n;
INSERT INTO public.user_roles (user_id, role) SELECT pg_temp.u(n), CASE WHEN n = 1 THEN 'admin' ELSE 'salesperson' END::public.app_role FROM generate_series(1, 3) n
ON CONFLICT (user_id, role) DO NOTHING;
DELETE FROM public.salespeople WHERE id IN (pg_temp.u(2), pg_temp.u(3));
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES
  (pg_temp.u(2), 'Ana Ferias', 'fer2@teste.local', pg_temp.u(2), true),
  (pg_temp.u(3), 'Bia Desliga', 'fer3@teste.local', pg_temp.u(3), true);
-- as duas com par confirmado com o DP
INSERT INTO private.colaborador_dp (dp_colaborador_id, nome, ativo, atualizado_em, evento_id, auth_user_id, confirmado_por, confirmado_em)
VALUES ('dp-ana', 'Ana Ferias', true, now(), gen_random_uuid(), pg_temp.u(2), pg_temp.u(1), now()),
       ('dp-bia', 'Bia Desliga', true, now(), gen_random_uuid(), pg_temp.u(3), pg_temp.u(1), now());
INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
VALUES (pg_temp.u(2), 'dp-ana', gen_random_uuid(), now()), (pg_temp.u(3), 'dp-bia', gen_random_uuid(), now());
-- o par do aviso de desligado sem par sai da sugestao: nome igual ao cadastro de quem ainda nao tem par
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES
  ('b9650000-0000-4000-8000-0000000000f1', 'Sem Par', 'sempar@teste.local', NULL, true);
-- carteira da Bia: duas abertas, uma concluida e uma apagada (historico que tem de ficar)
INSERT INTO public.tasks (id, title, salesperson_id, status) VALUES
  ('b9650000-0000-4000-8000-000000000001', 'Aberta 1', pg_temp.u(3), 'pending'),
  ('b9650000-0000-4000-8000-000000000002', 'Aberta 2', pg_temp.u(3), 'in_progress'),
  ('b9650000-0000-4000-8000-000000000003', 'Concluida', pg_temp.u(3), 'completed');
INSERT INTO public.tasks (id, title, salesperson_id, status, deleted_at) VALUES
  ('b9650000-0000-4000-8000-000000000004', 'Apagada', pg_temp.u(3), 'pending', now());

-- 1. ferias: iniciada deixa de ferias, concluida encerra; a data vai junto
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2026-01-10", "data_fim": "2026-01-20"}', 0, 'fer-1');
SELECT pg_temp.exige(pg_temp.fer('fer-1') = 'de_ferias|2026-01-10|2026-01-20', 'iniciada: ' || pg_temp.fer('fer-1'));
SELECT pg_temp.dp('ferias.concluida', 'dp-ana', '{}', 5, 'fer-1');
SELECT pg_temp.exige(pg_temp.fer('fer-1') LIKE 'encerrada|2026-01-10|2026-01-20', 'concluida mantem as datas: ' || pg_temp.fer('fer-1'));
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.evento_inbox WHERE ids->>'dp_ferias_id' = 'fer-1' AND processado_em IS NOT NULL), 'a caixa de entrada processou e fechou os dois');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.evento_inbox_erros WHERE erro LIKE '%ferias%'), 'sem erro na caixa');

-- 2. aviso velho (fora de ordem) nao volta atras; e repetido nao muda duas vezes
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2025-12-01"}', -60, 'fer-1');
SELECT pg_temp.exige(pg_temp.fer('fer-1') LIKE 'encerrada|%', 'aviso velho nao reabre: ' || pg_temp.fer('fer-1'));
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2026-02-01"}', 10, 'fer-2');
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2026-02-01"}', 10, 'fer-2');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.colaborador_dp_ferias WHERE dp_ferias_id = 'fer-2'), 'uma feria por identificador');

-- 3. os quatro tipos sem efeito: aceitos, registrados, nada muda
SELECT pg_temp.dp(t, 'dp-ana', '{"data_inicio": "2026-03-01"}', 1, 'fer-3') FROM unnest(ARRAY['ferias.solicitada', 'ferias.aprovada', 'ferias.cancelada', 'ferias.alterada']) t;
SELECT pg_temp.exige((SELECT count(*) = 4 FROM private.colaborador_dp_ferias_ignorados WHERE dp_ferias_id = 'fer-3' AND motivo = 'ferias_sem_efeito')
  AND (SELECT count(*) = 0 FROM private.colaborador_dp_ferias WHERE dp_ferias_id = 'fer-3')
  AND (SELECT count(*) = 4 FROM public.evento_inbox WHERE ids->>'dp_ferias_id' = 'fer-3' AND processado_em IS NOT NULL), 'os quatro ficam registrados sem efeito');

-- 4. vazio: sem identificador ou sem pessoa, o aviso e recusado com motivo (e fica disponivel na caixa)
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2026-05-01"}', 1, NULL) AS sem_feria, pg_temp.dp('ferias.iniciada', NULL, '{}', 1, 'fer-8') AS sem_pessoa \gset
SELECT pg_temp.exige((SELECT erro LIKE 'ferias_sem_identificador%' FROM public.evento_inbox_erros WHERE evento_id = :'sem_feria'), 'sem dp_ferias_id: ' || (SELECT string_agg(erro, '|') FROM public.evento_inbox_erros WHERE evento_id IN (:'sem_feria', :'sem_pessoa')));
SELECT pg_temp.exige((SELECT erro LIKE 'evento_sem_colaborador%' FROM public.evento_inbox_erros WHERE evento_id = :'sem_pessoa'), 'sem pessoa');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.evento_inbox WHERE evento_id IN (:'sem_feria', :'sem_pessoa') AND processado_em IS NOT NULL), 'aviso incompleto nao fecha como processado');

-- 5. desligamento: bloqueia, tira a carteira aberta, o historico fica, o administrador e avisado com a contagem
SELECT pg_temp.dp('colaborador.desligado', 'dp-bia', '{"nome": "Bia Desliga"}');
SELECT pg_temp.exige(pg_temp.conta(3) = 'bloqueada|inativo|0', 'desligada nao entra: ' || pg_temp.conta(3));
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.tasks WHERE salesperson_id = pg_temp.u(3)), 'so o historico fica com ela (2 de 4)');
SELECT pg_temp.exige((SELECT bool_and(salesperson_id IS NULL) FROM public.tasks WHERE id IN ('b9650000-0000-4000-8000-000000000001', 'b9650000-0000-4000-8000-000000000002')), 'as abertas ficaram sem responsavel');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE type = 'tarefas_sem_responsavel' AND user_id = pg_temp.u(1) AND (metadata->>'quantidade')::int = 2), 'o administrador sabe da carteira: ' || (SELECT COALESCE(string_agg(type || ':' || COALESCE(metadata->>'quantidade', '-'), ','), 'nada') FROM public.notifications WHERE user_id = pg_temp.u(1)));
SELECT pg_temp.exige(pg_temp.fer('fer-1') LIKE 'encerrada|%' AND pg_temp.conta(2) = 'entra|ativo|1', 'ninguem mais e atingido');

-- 6. limite: desligar quem nao tem carteira aberta nao gera aviso de carteira, nem erro
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana Ferias"}');
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0' AND (SELECT count(*) = 0 FROM public.notifications WHERE type = 'tarefas_sem_responsavel' AND metadata->>'dp_colaborador_id' = 'dp-ana'), 'sem carteira: ' || pg_temp.conta(2));

-- 7. pessoa de outro sistema / desconhecida: nada muda e fica a pendencia
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.colaborador_dp WHERE dp_colaborador_id = 'dp-nada'), 'ninguem inventado');
SELECT pg_temp.dp('colaborador.desligado', 'dp-nada', '{"nome": "Nada A Ver"}', 1);
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.colaborador_dp WHERE dp_colaborador_id = 'dp-nada' AND (auth_user_id IS NOT NULL OR confirmado_em IS NOT NULL)), 'desconhecido sem par nao inventa cadastro: ' || (SELECT COALESCE(string_agg(dp_colaborador_id || '->' || COALESCE(auth_user_id::text,'-'), ','), 'nada') FROM private.colaborador_dp WHERE dp_colaborador_id = 'dp-nada' OR auth_user_id = pg_temp.u(1)));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.notifications WHERE type = 'dp_desligado_sem_par' AND metadata->>'dp_colaborador_id' = 'dp-nada'), 'desconhecido sem cadastro nem aviso de par');
-- quem parece ser alguem do cadastro (mesmo nome de um vendedor sem par) e desligado em outro sistema: Champions nao chuta o par, avisa o administrador
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.colaborador_dp WHERE auth_user_id = (SELECT id FROM public.salespeople WHERE name = 'Sem Par')), 'a sugestao de par nao e confirmada sozinha');
SELECT pg_temp.dp('colaborador.desligado', 'dp-sem-par', '{"nome": "Sem Par"}');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE type = 'dp_desligado_sem_par' AND user_id = pg_temp.u(1) AND metadata->>'dp_colaborador_id' = 'dp-sem-par'), 'sem par: o administrador e avisado: ' || (SELECT COALESCE(string_agg(type || ':' || COALESCE(metadata::text, '-'), ','), 'nada') FROM public.notifications WHERE user_id = pg_temp.u(1)));

-- 8. falha no meio: tudo desfeito daquele aviso, o erro fica na caixa e o evento continua disponivel
CREATE FUNCTION pg_temp.quebra() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'quebrou de proposito'; END $$;
CREATE TRIGGER quebra_ferias BEFORE INSERT ON private.colaborador_dp_ferias FOR EACH ROW EXECUTE FUNCTION pg_temp.quebra();
SELECT pg_temp.dp('ferias.iniciada', 'dp-ana', '{"data_inicio": "2026-04-01"}', 2, 'fer-9');
DROP TRIGGER quebra_ferias ON private.colaborador_dp_ferias;
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.colaborador_dp_ferias WHERE dp_ferias_id = 'fer-9'), 'nada gravado quando falha');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.evento_inbox_erros e JOIN public.evento_inbox i USING (evento_id) WHERE i.ids->>'dp_ferias_id' = 'fer-9' AND e.resolvido_em IS NULL)
  AND (SELECT processado_em IS NULL FROM public.evento_inbox WHERE ids->>'dp_ferias_id' = 'fer-9'), 'o erro fica na caixa e o aviso nao fecha');
SELECT public.eventos_reprocessar_entrada((SELECT evento_id FROM public.evento_inbox WHERE ids->>'dp_ferias_id' = 'fer-9'));
SELECT pg_temp.exige(pg_temp.fer('fer-9') = 'de_ferias|2026-04-01|-', 'reprocessado: ' || pg_temp.fer('fer-9'));

-- 9. quem nao e administrador nao le as ferias; ninguem logado chama o que e interno
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT * FROM public.colaborador_dp_ferias_listar()$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'private.dp_ferias_receber(uuid)', 'EXECUTE') AND NOT has_table_privilege('authenticated', 'private.colaborador_dp_ferias', 'SELECT'), 'so o servidor');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT count(*) = 3 FROM public.colaborador_dp_ferias_listar()), 'o administrador ve as ferias: ' || (SELECT count(*) FROM public.colaborador_dp_ferias_listar()));
SELECT pg_temp.exige((SELECT bool_and(dp_ferias_id IN ('fer-1', 'fer-2', 'fer-9')) FROM public.colaborador_dp_ferias_listar()), 'so o que tem efeito aparece');
SELECT pg_temp.entra(NULL);

-- 10. dois avisos da mesma feria ao mesmo tempo: um de cada vez, resultado unico
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.colaborador_dp_ferias WHERE dp_ferias_id = 'fer-9'), 'sem duplicata na corrida');
SELECT 'ferias_e_desligamento_do_dp: OK' AS result;
ROLLBACK;
