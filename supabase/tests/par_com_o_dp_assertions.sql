-- pre-migration: SELECT (to_regclass('private.colaborador_dp') IS NOT NULL)::int
-- Asserções da migration 20270369000000 (o par com o Departamento Pessoal é confirmado pelo administrador).
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/par_com_o_dp_assertions.sql
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('a9640000-0000-4000-8000-00000000000' || n)::uuid $$;
CREATE FUNCTION pg_temp.entra(n int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', CASE WHEN n IS NULL THEN '{"role":"service_role"}' ELSE json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text END, true),
         set_config('request.jwt.claim.sub', COALESCE(pg_temp.u(n)::text, ''), true), set_config('request.jwt.claim.role', CASE WHEN n IS NULL THEN 'service_role' ELSE 'authenticated' END, true) $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_codigo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'falhou: aceitou o que devia recusar com %', p_codigo;
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT LIKE '[' || p_codigo || ']%' THEN RAISE; END IF;
END $$;
-- o DP manda; minutos = hora da mudanca. A caixa de entrada trata ao receber
CREATE FUNCTION pg_temp.dp(p_tipo text, p_dp text, p_dados jsonb, minutos int DEFAULT 0) RETURNS void LANGUAGE sql AS $$
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  VALUES (gen_random_uuid(), p_tipo, 'dp', now() + make_interval(mins => minutos - 60), jsonb_build_object('dp_colaborador_id', p_dp), p_dados || jsonb_build_object('atualizado_em', now() + make_interval(mins => minutos - 60))) $$;
-- entra? | vendedor ativo? | sessoes
CREATE FUNCTION pg_temp.conta(n int) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', CASE WHEN u.banned_until > now() THEN 'bloqueada' ELSE 'entra' END, COALESCE((SELECT string_agg(CASE WHEN s.is_active THEN 'ativo' ELSE 'inativo' END, '+' ORDER BY s.id) FROM public.salespeople s WHERE s.auth_user_id = u.id), '-'), (SELECT count(*) FROM auth.sessions x WHERE x.user_id = u.id))
    FROM auth.users u WHERE u.id = pg_temp.u(n) $$;
CREATE FUNCTION pg_temp.lista(p_dp text) RETURNS text LANGUAGE sql AS $$
  SELECT concat_ws('|', situacao, COALESCE(sugestao_forca, '-'), COALESCE(right(sugestao_login_id::text, 1), '-'), COALESCE(right(login_id::text, 1), '-')) FROM public.colaborador_dp_listar() WHERE dp_colaborador_id = p_dp $$;

-- 1 administradora; 2 vendedora, com e-mail igual ao do DP; 3 vendedor homonimo; 4 administradora sem cadastro de vendedor; 5 vendedor sem relacao
SELECT pg_temp.entra(NULL);
DELETE FROM public.user_roles;
INSERT INTO auth.users (id, email, email_confirmed_at) SELECT pg_temp.u(n), 'par' || n || '@teste.local', now() FROM generate_series(1, 5) n;
INSERT INTO auth.sessions (id, user_id) SELECT gen_random_uuid(), pg_temp.u(n) FROM generate_series(1, 5) n;
-- O trigger handle_new_user_role ja cria o papel padrao ao nascer a pessoa; aqui so acerta quem e admin.
INSERT INTO public.user_roles (user_id, role) SELECT pg_temp.u(n), CASE WHEN n IN (1, 4) THEN 'admin' ELSE 'salesperson' END::public.app_role FROM generate_series(1, 5) n
ON CONFLICT (user_id, role) DO NOTHING;
DELETE FROM public.salespeople WHERE auth_user_id::text LIKE 'a964%';
INSERT INTO public.salespeople (id, name, email, auth_user_id, is_active) VALUES (pg_temp.u(2), 'Ana Lima', 'par2@teste.local', pg_temp.u(2), true), (pg_temp.u(3), 'Bruno Reis', 'par3@teste.local', pg_temp.u(3), true),
  (pg_temp.u(5), 'Caio', 'par5@teste.local', pg_temp.u(5), true);
SELECT pg_temp.dp('colaborador.criado', 'dp-ana', '{"nome": "Ana L.", "email_corporativo": " Par2@Teste.local ", "cargo": "Vendedora", "ativo": true}');
SELECT pg_temp.dp('colaborador.criado', 'dp-bruno', '{"nome": "bruno reis", "ativo": true}');
SELECT pg_temp.dp('colaborador.criado', 'dp-dani', '{"nome": "Dani", "email_corporativo": "par4@teste.local", "ativo": true}');
SELECT pg_temp.dp('colaborador.criado', 'dp-fora', '{"nome": "Estoquista", "email_corporativo": "fora@teste.local", "ativo": true}');

-- 1. ninguem e ligado sozinho, nem com o e-mail igual; a sugestao aparece so para o administrador
SELECT pg_temp.exige((SELECT count(*) = 0 FROM private.vendedor_dp WHERE dp_colaborador_id LIKE 'dp-%') AND (SELECT bool_and(confirmado_em IS NULL AND auth_user_id IS NULL) FROM private.colaborador_dp), 'nada ligado sozinho');
SELECT pg_temp.entra(2);
SELECT pg_temp.recusa($$SELECT * FROM public.colaborador_dp_listar()$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.recusa($$SELECT * FROM public.colaborador_dp_sem_par()$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-ana', pg_temp.u(2))$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_desfazer('dp-ana', 'quero sair')$$, 'SO_ADMINISTRADOR');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige(pg_temp.lista('dp-ana') = 'aguardando_par|email|2|-' AND pg_temp.lista('dp-bruno') = 'aguardando_par|nome|3|-' AND pg_temp.lista('dp-dani') = 'aguardando_par|email|4|-' AND pg_temp.lista('dp-fora') = 'aguardando_par|-|-|-',
  'sugestoes: ' || concat_ws(' ', pg_temp.lista('dp-ana'), pg_temp.lista('dp-bruno'), pg_temp.lista('dp-dani'), pg_temp.lista('dp-fora')));

-- 2. confirmar: um login para uma pessoa, e uma pessoa para um login
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-nada', pg_temp.u(2))$$, 'COLABORADOR_NAO_ENCONTRADO');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-ana')$$, 'ESCOLHA_O_LOGIN');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-ana', pg_temp.u(2), pg_temp.u(3))$$, 'VENDEDOR_INVALIDO');
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-ana', pg_temp.u(2)) = 'confirmado', 'confirma pelo vendedor');
SELECT pg_temp.exige(pg_temp.lista('dp-ana') = 'confirmado|-|-|2' AND (SELECT dp_colaborador_id = 'dp-ana' FROM private.vendedor_dp WHERE salesperson_id = pg_temp.u(2)), 'par gravado: ' || pg_temp.lista('dp-ana'));
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-bruno', pg_temp.u(2))$$, 'JA_TEM_PAR');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-bruno', NULL, pg_temp.u(2))$$, 'JA_TEM_PAR');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_confirmar('dp-ana', pg_temp.u(3))$$, 'JA_TEM_PAR');
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-dani', NULL, pg_temp.u(4)) = 'confirmado', 'quem nao vende confirma pelo login');
SELECT pg_temp.exige((SELECT string_agg(right(login_id::text, 1), ',' ORDER BY login_id) FROM public.colaborador_dp_sem_par() WHERE email LIKE 'par%@teste.local') = '1,3,5', 'sobram os sem par');

-- 3. desligado perde o acesso; aviso velho nao desfaz; ativo de novo devolve
SELECT pg_temp.entra(NULL);
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "cargo": "Vendedora 2", "ativo": true}', 1);
SELECT pg_temp.exige(pg_temp.conta(2) = 'entra|ativo|1' AND (SELECT count(*) = 0 FROM private.acesso_dp WHERE dp_colaborador_id = 'dp-ana'), 'mudanca de cargo nao mexe no acesso');
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana L."}', 5);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0', 'desligada: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 3);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0', 'aviso velho nao devolve');
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": false}', 7);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM private.acesso_dp WHERE dp_colaborador_id = 'dp-ana'), 'segundo aviso de desligada nao repete');
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 9);
SELECT pg_temp.exige(pg_temp.conta(2) = 'entra|ativo|0', 'recontratada volta a entrar: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-dani', '{"nome": "Dani", "ativo": false}', 9);
SELECT pg_temp.exige(pg_temp.conta(4) = 'bloqueada|-|0' AND pg_temp.conta(1) = 'entra|-|1', 'administradora desligada; a outra fica: ' || pg_temp.conta(4));

-- 4. desligado sem par nao passa em silencio; quem nunca teve login aqui nao gera alarme
SELECT pg_temp.dp('colaborador.desligado', 'dp-bruno', '{"nome": "Bruno Reis"}', 5);
SELECT pg_temp.dp('colaborador.atualizado', 'dp-bruno', '{"nome": "Bruno Reis", "ativo": false}', 6);
SELECT pg_temp.dp('colaborador.desligado', 'dp-fora', '{"nome": "Estoquista"}', 5);
SELECT pg_temp.exige(pg_temp.conta(3) = 'entra|ativo|1', 'sem par confirmado o acesso nao muda');
SELECT pg_temp.exige((SELECT count(*) FILTER (WHERE metadata->>'dp_colaborador_id' = 'dp-bruno') = 2 AND count(*) FILTER (WHERE metadata->>'dp_colaborador_id' = 'dp-fora') = 0 FROM public.notifications WHERE type = 'dp_desligado_sem_par'), 'os administradores sao avisados uma vez');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT dp_colaborador_id = 'dp-bruno' AND situacao = 'desligado_sem_par' FROM public.colaborador_dp_listar() LIMIT 1), 'fica no alto da lista');
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-bruno', pg_temp.u(3)) = 'bloqueado', 'confirmou, perde o acesso na hora');
SELECT pg_temp.exige(pg_temp.conta(3) = 'bloqueada|inativo|0', 'bloqueado: ' || pg_temp.conta(3));

-- 4b. quem o DP tirou do Champions e segue empregado nao volta com a proxima atualizacao de cadastro
SELECT pg_temp.entra(NULL);
CREATE FUNCTION pg_temp.acesso(p_tipo text, p_dp text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  VALUES (v, p_tipo, 'dp', clock_timestamp(), jsonb_build_object('dp_colaborador_id', p_dp), jsonb_build_object('sistema', 'champions', 'vigencia', jsonb_build_object('inicio', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD'))));
  RETURN (SELECT x.resultado FROM private.acesso_dp x WHERE x.evento_id = v);
END $$;
CREATE FUNCTION pg_temp.duvidas(p_dp text) RETURNS bigint LANGUAGE sql AS $$ SELECT count(*) FROM public.notifications WHERE type = 'acesso_dp' AND user_id = pg_temp.u(1) AND metadata->>'resultado' = 'retirada_vale' AND metadata->>'dp_colaborador_id' = p_dp $$;
SELECT pg_temp.exige(pg_temp.acesso('acesso.revogar', 'dp-ana') = 'bloqueado', 'tirada so do Champions, no mesmo dia em que voltou');
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "cargo": "Compras", "ativo": true}', 11);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0' AND pg_temp.duvidas('dp-ana') = 0, 'mudou o cargo e continua sem acesso: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana L."}', 13);
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 15);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0' AND pg_temp.duvidas('dp-ana') = 1, 'recontratada com a retirada do Champions de pe: sem acesso, e o administrador sabe: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 17);
SELECT pg_temp.exige(pg_temp.duvidas('dp-ana') = 1, 'avisado uma vez');
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana L."}', 19);
SELECT pg_temp.exige(pg_temp.acesso('acesso.provisionar', 'dp-ana') = 'retirada_vale' AND pg_temp.conta(2) = 'bloqueada|inativo|0' AND pg_temp.duvidas('dp-ana') = 2, 'devolver o Champions a quem segue desligado nao abre: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 21);
SELECT pg_temp.exige(pg_temp.conta(2) = 'entra|ativo|0', 'com os dois a favor, volta: ' || pg_temp.conta(2));
-- aviso que nao diz se esta ativa mantem o que ja se sabia
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana L."}', 22);
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana Lima", "cargo": "x"}', 22 + 1);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0', 'sem ativo e sem status, continua desligada: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "status": "ferias"}', 24);
SELECT pg_temp.exige(pg_temp.conta(2) = 'entra|ativo|0', 'situacao diferente de desligado conta como ativa');
-- desligado com a mesma hora de uma atualizacao: vale o desligamento
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 26);
SELECT pg_temp.dp('colaborador.desligado', 'dp-ana', '{"nome": "Ana L."}', 26);
SELECT pg_temp.exige(pg_temp.conta(2) = 'bloqueada|inativo|0', 'mesma hora: ' || pg_temp.conta(2));
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ana', '{"nome": "Ana L.", "ativo": true}', 28);
-- retirada que chegou antes do par vale quando o par e confirmado, e acompanha a pessoa se o par estava errado
SELECT pg_temp.dp('colaborador.criado', 'dp-eva', '{"nome": "Caio", "ativo": true}');
SELECT pg_temp.exige(pg_temp.acesso('acesso.revogar', 'dp-eva') = 'sem_conta', 'sem par ainda');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE type = 'dp_desligado_sem_par' AND user_id = pg_temp.u(1) AND metadata->>'dp_colaborador_id' = 'dp-eva'), 'retirada sem par: o administrador sabe, com a sugestao');
SELECT pg_temp.exige(pg_temp.acesso('acesso.revogar', 'dp-ivo') = 'sem_conta' AND (SELECT count(*) = 0 FROM public.notifications WHERE metadata->>'dp_colaborador_id' = 'dp-ivo'), 'quem nunca apareceu aqui nao gera alarme');
SELECT pg_temp.dp('colaborador.criado', 'dp-ivo', '{"nome": "Ivo", "email_corporativo": "par5@teste.local", "ativo": true}');
SELECT pg_temp.dp('colaborador.atualizado', 'dp-ivo', '{"nome": "Ivo", "ativo": true}', 2);
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.notifications WHERE type = 'dp_desligado_sem_par' AND user_id = pg_temp.u(1) AND metadata->>'dp_colaborador_id' = 'dp-ivo'), 'a ficha chegou depois da retirada: avisa uma vez');
SELECT pg_temp.entra(1);
SELECT pg_temp.exige((SELECT array_agg(dp_colaborador_id ORDER BY dp_colaborador_id) @> ARRAY['dp-eva', 'dp-ivo'] FROM (SELECT * FROM public.colaborador_dp_listar() LIMIT 2) l WHERE situacao = 'retirado_sem_par'), 'e os dois ficam no alto da lista');
SELECT pg_temp.entra(NULL);
SELECT pg_temp.entra(1);
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-eva', pg_temp.u(5)) = 'bloqueado' AND pg_temp.conta(5) = 'bloqueada|inativo|0', 'o par confirmado leva a retirada: ' || pg_temp.conta(5));
SELECT public.colaborador_dp_desfazer('dp-eva', 'nao era o Caio');
SELECT pg_temp.exige(pg_temp.conta(5) = 'entra|ativo|0', 'desfeito, o login errado volta: ' || pg_temp.conta(5));
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-eva', NULL, pg_temp.u(5)) = 'bloqueado', 'e a retirada continua valendo para a pessoa');
SELECT public.colaborador_dp_desfazer('dp-eva', 'nao era o Caio');

-- 5. desfazer pede motivo, solta o par e nao mexe no acesso; tudo fica na trilha
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_desfazer('dp-ana', ' ')$$, 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.recusa($$SELECT public.colaborador_dp_desfazer('dp-fora', 'nao tem par')$$, 'SEM_PAR');
SELECT public.colaborador_dp_desfazer('dp-ana', 'era outra Ana');
SELECT pg_temp.exige(pg_temp.lista('dp-ana') = 'aguardando_par|email|2|-' AND (SELECT count(*) = 0 FROM private.vendedor_dp WHERE salesperson_id = pg_temp.u(2)) AND pg_temp.conta(2) = 'entra|ativo|0', 'desfeito: ' || pg_temp.lista('dp-ana'));
-- homonimo confirmado por engano: desfazer devolve o acesso, e o par certo e bloqueado
SELECT public.colaborador_dp_desfazer('dp-bruno', 'era o homonimo');
SELECT pg_temp.exige(pg_temp.conta(3) = 'entra|ativo|0', 'desfazer devolve o acesso que o par tirou: ' || pg_temp.conta(3));
SELECT pg_temp.exige(public.colaborador_dp_confirmar('dp-bruno', pg_temp.u(5)) = 'bloqueado', 'o par certo perde o acesso');
SELECT pg_temp.exige(pg_temp.conta(5) = 'bloqueada|inativo|0' AND pg_temp.conta(3) = 'entra|ativo|0', 'so o certo fica bloqueado: ' || pg_temp.conta(5));
-- segundo cadastro de vendedor da mesma pessoa ja desligada: sai junto
SELECT pg_temp.entra(NULL);
INSERT INTO public.salespeople (id, name, email, is_active) VALUES (pg_temp.u(6), 'Caio 2', 'par6@teste.local', true);
SELECT pg_temp.entra(1);
SELECT public.colaborador_dp_confirmar('dp-bruno', pg_temp.u(6));
SELECT pg_temp.exige((SELECT NOT is_active FROM public.salespeople WHERE id = pg_temp.u(6)), 'segundo cadastro sai junto');
SELECT pg_temp.exige((SELECT string_agg(acao || COALESCE(':' || motivo, ''), ' ' ORDER BY id) FROM private.colaborador_dp_trilha WHERE dp_colaborador_id = 'dp-ana' AND feito_por = pg_temp.u(1)) = 'confirmado desfeito:era outra Ana', 'trilha');
SELECT pg_temp.exige((SELECT NOT bool_or(has_table_privilege('authenticated', t, 'SELECT')) FROM unnest(ARRAY['private.colaborador_dp', 'private.colaborador_dp_trilha']) t), 'tabelas fechadas');
SELECT 'par_com_o_dp: OK' AS result;
ROLLBACK;
