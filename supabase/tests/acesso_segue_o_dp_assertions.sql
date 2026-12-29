-- pre-migration: SELECT (to_regclass('private.acesso_dp') IS NOT NULL)::int
-- Asserções da migration 20270367000000 (o acesso segue o aviso do Departamento Pessoal).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/acesso_segue_o_dp_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9600000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.e(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('f9600000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- manda o aviso como o DP manda e devolve o que o Champions fez; dias = quando passa a valer
CREATE FUNCTION pg_temp.dp(n int, p_tipo text, p_dp text, dias int DEFAULT 0, p_sistema text DEFAULT 'promo_champions', p_origem text DEFAULT 'dp') RETURNS text LANGUAGE plpgsql AS $$
DECLARE r jsonb;
BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
  VALUES (pg_temp.e(n), p_tipo, p_origem, jsonb_build_object('dp_colaborador_id', p_dp),
          jsonb_build_object('sistema', p_sistema, 'perfil', 'vendedor', 'vigencia', jsonb_build_object('inicio', now() + make_interval(days => dias, secs => n)), 'motivo', 'x'), now() + make_interval(secs => n));
  r := public.eventos_tratador_do_sistema(pg_temp.e(n));
  RETURN COALESCE(r->>'resultado', r->>'ignorado', r::text);
END $$;
-- entra? | vendedor ativo? | sessoes | a API recusa?
CREATE FUNCTION pg_temp.conta(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', CASE WHEN u.banned_until > now() THEN 'bloqueada' ELSE 'entra' END, COALESCE((SELECT CASE WHEN s.is_active THEN 'ativo' ELSE 'inativo' END FROM public.salespeople s WHERE s.auth_user_id = u.id), '-'),
                   (SELECT count(*) FROM auth.sessions x WHERE x.user_id = u.id), private.conta_desativada(u.id))
    FROM auth.users u WHERE u.id = pg_temp.u(n) $$;

-- 1 vendedora; 2 e 3 administradores, sem cadastro de vendedor; 4 outro vendedor; administradores que nao contam: 5 conta de teste,
-- 6 sem e-mail confirmado; 7 vira administrador no fim
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'service_role', true);
DELETE FROM public.user_roles;
INSERT INTO auth.users (id, email, email_confirmed_at, raw_app_meta_data) SELECT pg_temp.u(n), 'acesso' || n || '@teste.local', CASE WHEN n <> 6 THEN now() END, CASE WHEN n IN (2, 3) THEN jsonb_build_object('dp_colaborador_id', 'dp-' || n) ELSE '{}' END FROM generate_series(1, 7) n;
INSERT INTO auth.sessions (id, user_id) SELECT gen_random_uuid(), pg_temp.u(n) FROM generate_series(1, 4) n, generate_series(1, 2);
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(1), 'salesperson'), (pg_temp.u(2), 'admin'), (pg_temp.u(3), 'admin'), (pg_temp.u(4), 'salesperson'),
  (pg_temp.u(5), 'admin'), (pg_temp.u(6), 'admin');
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active, eh_teste) SELECT pg_temp.u(n), 'V' || n, 'acesso' || n || '@teste.local', pg_temp.u(n), true, n = 5 FROM unnest(ARRAY[1, 4, 5]) n;
INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em) VALUES (pg_temp.u(1), 'dp-1', pg_temp.e(91), now()), (pg_temp.u(4), 'dp-4', pg_temp.e(94), now());

-- 1. so o DP, so para o Champions
DO $$ BEGIN
  PERFORM pg_temp.dp(1, 'acesso.revogar', 'dp-1', 0, 'promo_champions', 'finance'); RAISE EXCEPTION 'falhou: aceitou de outro sistema';
EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'origem_nao_e_dono%' THEN RAISE; END IF; END $$;
SELECT pg_temp.exige(pg_temp.dp(2, 'acesso.revogar', 'dp-1', 0, 'promo_finance') = 'outro_sistema' AND pg_temp.conta(1) = 'entra|ativo|2|f', 'aviso para outro sistema nao mexe aqui');

-- 2. revogar: nao entra, sessoes encerradas, vendedor inativo, API recusa; nada e apagado
SELECT pg_temp.dp(3, 'acesso.revogar', 'dp-1');
SELECT private.acesso_aplicar(now() + interval '1 minute');
SELECT pg_temp.exige(pg_temp.conta(1) = 'bloqueada|inativo|0|t', 'revogado: ' || pg_temp.conta(1));
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.user_roles WHERE user_id = pg_temp.u(1)) AND pg_temp.conta(4) = 'entra|ativo|2|f', 'papel fica, e ninguem mais muda');
SELECT pg_temp.exige((SELECT acao = 'revogar' AND resultado = 'bloqueado' AND salesperson_id = pg_temp.u(1) AND auth_user_id = pg_temp.u(1) AND motivo = 'x' FROM private.acesso_dp WHERE evento_id = pg_temp.e(3)), 'registro do que foi feito');
SELECT pg_temp.exige((SELECT count(*) = 4 FROM public.notifications WHERE type = 'acesso_dp' AND metadata->>'resultado' = 'bloqueado'), 'os administradores ficam sabendo');

-- 3. devolver; e um aviso velho que chega depois nao bloqueia de novo
SELECT pg_temp.dp(5, 'acesso.provisionar', 'dp-1');
INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, ocorrido_em) VALUES (pg_temp.e(4), 'dp-1', 'revogar', now() - interval '1 day', now() - interval '1 day');
SELECT private.acesso_aplicar(now() + interval '1 minute');
SELECT pg_temp.exige(pg_temp.conta(1) = 'entra|ativo|0|f' AND (SELECT resultado = 'superado' FROM private.acesso_dp WHERE evento_id = pg_temp.e(4)), 'devolvido: ' || pg_temp.conta(1));

-- 4. data futura espera
SELECT pg_temp.exige(pg_temp.dp(6, 'acesso.revogar', 'dp-4', 3) = 'espera_a_data' AND pg_temp.conta(4) = 'entra|ativo|2|f', 'data futura espera');
SELECT pg_temp.exige(private.acesso_aplicar(now() + interval '2 days') = 0 AND private.acesso_aplicar(now() + interval '4 days') = 1 AND pg_temp.conta(4) LIKE 'bloqueada|inativo|0|%', 'e vale no dia: ' || pg_temp.conta(4));

-- 5. administrador sem cadastro de vendedor: bloqueia; o ultimo nao
SELECT pg_temp.dp(7, 'acesso.revogar', 'dp-2');
SELECT private.acesso_aplicar(now() + interval '1 minute');
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|-|0|t', 'administrador: ' || pg_temp.conta(2));
SELECT pg_temp.dp(8, 'acesso.revogar', 'dp-3');
SELECT private.acesso_aplicar(now() + interval '1 minute'), private.acesso_aplicar(now() + interval '2 minutes');
SELECT pg_temp.exige(pg_temp.conta(3) = 'entra|-|2|f' AND (SELECT resultado = 'unico_administrador' AND aplicado_em IS NULL FROM private.acesso_dp WHERE evento_id = pg_temp.e(8))
  AND (SELECT count(*) = 1 FROM public.notifications WHERE type = 'acesso_dp' AND priority = 'critical' AND user_id = pg_temp.u(3)), 'o unico administrador fica, e e avisado uma vez');

-- 6. quem nao tem conta aqui: retirar nao avisa ninguem; dar acesso avisa e nao cria conta
SELECT pg_temp.dp(9, 'acesso.revogar', 'dp-sem'), pg_temp.dp(10, 'acesso.provisionar', 'dp-novo');
SELECT private.acesso_aplicar(now() + interval '1 minute');
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(resultado = 'sem_conta') FROM private.acesso_dp WHERE evento_id IN (pg_temp.e(9), pg_temp.e(10)))
  AND (SELECT count(*) > 0 AND bool_and(metadata->>'dp_colaborador_id' = 'dp-novo') FROM public.notifications WHERE type = 'acesso_dp' AND metadata->>'resultado' = 'sem_conta')
  AND (SELECT count(*) = 7 FROM auth.users WHERE email LIKE 'acesso%@teste.local'), 'sem conta');

-- chegou outro administrador de verdade: o aviso que esperava passa a valer
INSERT INTO public.user_roles (user_id, role) VALUES (pg_temp.u(7), 'admin');
SELECT private.acesso_aplicar(now() + interval '3 minutes');
SELECT pg_temp.exige(pg_temp.conta(3) = 'bloqueada|-|0|t' AND (SELECT resultado = 'bloqueado' AND aplicado_em IS NOT NULL FROM private.acesso_dp WHERE evento_id = pg_temp.e(8)), 'depois sai: ' || pg_temp.conta(3));

-- 6b. vale o aviso mais novo, pela hora em que o DP o emitiu; na duvida, sem acesso e com aviso ao administrador
CREATE FUNCTION pg_temp.em(p_quando interval, p_tipo text, p_dp text, p_inicio text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v uuid := gen_random_uuid(); r jsonb;
BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
  VALUES (v, p_tipo, 'dp', jsonb_build_object('dp_colaborador_id', p_dp), jsonb_build_object('sistema', 'champions', 'vigencia', jsonb_build_object('inicio', p_inicio)), now() + p_quando);
  r := public.eventos_tratador_do_sistema(v);
  RETURN COALESCE((SELECT x.resultado FROM private.acesso_dp x WHERE x.evento_id = v), r->>'resultado');
END $$;
CREATE FUNCTION pg_temp.dia(p_dias int) RETURNS text LANGUAGE sql AS $$ SELECT ((now() AT TIME ZONE 'America/Sao_Paulo')::date + p_dias)::text $$;
CREATE FUNCTION pg_temp.avisou(p_dp text) RETURNS bigint LANGUAGE sql AS $$ SELECT count(*) FROM public.notifications WHERE type = 'acesso_dp' AND user_id = pg_temp.u(7) AND metadata->>'resultado' = 'retirada_vale' AND metadata->>'dp_colaborador_id' = p_dp $$;
INSERT INTO auth.users (id, email, email_confirmed_at) SELECT pg_temp.u(n), 'novo' || n || '@teste.local', now() FROM generate_series(8, 9) n;
INSERT INTO public.user_roles (user_id, role) SELECT pg_temp.u(n), 'salesperson' FROM generate_series(8, 9) n;
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) SELECT pg_temp.u(n), 'V' || n, 'novo' || n || '@teste.local', pg_temp.u(n), true FROM generate_series(8, 9) n;
INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em) SELECT pg_temp.u(n), 'dp-' || n, pg_temp.e(90 + n), now() FROM generate_series(8, 9) n;
SELECT pg_temp.em('-3 hours', 'acesso.provisionar', 'dp-8', (now() - interval '3 hours')::text);
SELECT pg_temp.exige(pg_temp.em('-2 hours', 'acesso.revogar', 'dp-8', pg_temp.dia(0)) = 'bloqueado' AND pg_temp.conta(8) LIKE 'bloqueada|inativo|0|%', 'retirada so com a data ganha da devolucao dada antes, no mesmo dia: ' || pg_temp.conta(8));
SELECT pg_temp.exige((SELECT vale_de = date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo' FROM private.acesso_dp WHERE dp_colaborador_id = 'dp-8' AND acao = 'revogar'), 'so a data comeca a meia-noite daqui');
SELECT pg_temp.exige(pg_temp.em('-150 minutes', 'acesso.provisionar', 'dp-8', pg_temp.dia(0)) = 'superado' AND pg_temp.avisou('dp-8') = 0, 'devolucao mais velha que chega depois nao devolve');
SELECT pg_temp.exige(pg_temp.em('-2 hours', 'acesso.provisionar', 'dp-8', pg_temp.dia(0)) = 'retirada_vale' AND pg_temp.conta(8) LIKE 'bloqueada|%' AND pg_temp.avisou('dp-8') = 1, 'mesma hora: sem acesso, e o administrador sabe');
SELECT pg_temp.exige(pg_temp.em('-1 hour', 'acesso.provisionar', 'dp-8', pg_temp.dia(0)) = 'liberado' AND pg_temp.conta(8) LIKE 'entra|ativo|%', 'devolucao mais nova devolve, mesmo so com a data: ' || pg_temp.conta(8));
SELECT pg_temp.exige(pg_temp.em('-55 minutes', 'acesso.revogar', 'dp-8', (now() - interval '55 minutes')::text) = 'bloqueado' AND pg_temp.em('-52 minutes', 'acesso.provisionar', 'dp-8', pg_temp.dia(0)) = 'liberado', 'devolucao so com a data, dada depois de retirada com hora');
-- marcada para o futuro: a devolucao dada antes de ela comecar nao a cancela; a que vale depois dela, sim
SELECT pg_temp.exige(pg_temp.em('-50 minutes', 'acesso.revogar', 'dp-9', pg_temp.dia(20)) = 'espera_a_data' AND pg_temp.em('-40 minutes', 'acesso.provisionar', 'dp-9', pg_temp.dia(0)) = 'liberado', 'marcada, e devolucao antes');
SELECT private.acesso_aplicar(now() + interval '21 days');
SELECT pg_temp.exige((SELECT banned_until IS NOT NULL FROM auth.users WHERE id = pg_temp.u(9)) AND (SELECT count(*) = 1 FROM public.notifications WHERE type = 'acesso_dp' AND user_id = pg_temp.u(7) AND metadata->>'dp_colaborador_id' = 'dp-9' AND message LIKE '%devolucao mais nova%'), 'sai no dia marcado, e o administrador sabe da duvida');
SELECT pg_temp.exige(pg_temp.em('-30 minutes', 'acesso.provisionar', 'dp-9', pg_temp.dia(30)) = 'espera_a_data', 'volta marcada');
SELECT private.acesso_aplicar(now() + interval '31 days');
SELECT pg_temp.exige((SELECT banned_until IS NULL FROM auth.users WHERE id = pg_temp.u(9)), 'volta no dia marcado');
-- volta marcada e, antes do dia, retirada mais nova: nao volta
SELECT pg_temp.em('-20 minutes', 'acesso.provisionar', 'dp-8', pg_temp.dia(2)), pg_temp.em('-10 minutes', 'acesso.revogar', 'dp-8', pg_temp.dia(0));
SELECT private.acesso_aplicar(now() + interval '3 days');
SELECT pg_temp.exige(pg_temp.conta(8) LIKE 'bloqueada|inativo|%', 'a volta marcada antes da retirada nao devolve: ' || pg_temp.conta(8));
SELECT pg_temp.exige(pg_temp.em('-5 minutes', 'acesso.provisionar', 'dp-8', pg_temp.dia(10)) = 'espera_a_data' AND pg_temp.em('-15 minutes', 'acesso.provisionar', 'dp-8', pg_temp.dia(0)) = 'superado' AND pg_temp.conta(8) LIKE 'bloqueada|inativo|%', 'volta marcada nao conta antes do dia');
-- relogio do DP adiantado nao faz a devolucao passar na frente da retirada seguinte
SELECT pg_temp.em('2 hours', 'acesso.provisionar', 'dp-9', pg_temp.dia(0));
SELECT pg_temp.exige(pg_temp.em('3 hours', 'acesso.revogar', 'dp-9', pg_temp.dia(0)) = 'bloqueado', 'a retirada seguinte vale');
SELECT pg_temp.exige((SELECT bool_and(ocorrido_em <= clock_timestamp()) FROM private.acesso_dp), 'hora do futuro vira a hora da chegada');

-- 7. aviso incompleto vira erro na caixa de entrada; a rotina existe uma vez; ninguem logado chama
DO $$ BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em) VALUES (pg_temp.e(11), 'acesso.revogar', 'dp', '{"dp_colaborador_id": "dp-4"}', '{"sistema": "champions"}', now());
  PERFORM public.eventos_tratador_do_sistema(pg_temp.e(11)); RAISE EXCEPTION 'falhou: aceitou sem data';
EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'acesso_incompleto%' THEN RAISE; END IF; END $$;
SELECT pg_temp.exige((SELECT count(*) = 1 AND bool_and(active) FROM cron.job WHERE jobname = 'acesso-dp-aplicar-15min'), 'rotina');
SELECT pg_temp.exige(NOT has_function_privilege('authenticated', 'private.acesso_aplicar(timestamptz)', 'EXECUTE') AND NOT has_table_privilege('authenticated', 'private.acesso_dp', 'SELECT'), 'so o servidor');
SELECT 'acesso_segue_o_dp: OK' AS result;
ROLLBACK;
