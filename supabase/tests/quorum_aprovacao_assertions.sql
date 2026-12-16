-- Etapa 237 do docs/qa/04-PLANO.md -- quorum do fluxo de aprovacao comercial.
--
-- A regra que este arquivo trava: aprovacao e contagem de PESSOAS distintas, nao
-- de cliques. `decide_approval_request` (migration 20261219210000) libera a
-- solicitacao quando `count(approval_decisions approved no nivel atual)` alcanca
-- `approval_workflows.required_approvers`. Tres propriedades disso sao faceis de
-- perder numa refatoracao e todas as tres custam negocio:
--
--   1. uma aprovacao de duas NAO muda o status (senao o quorum e decorativo --
--      foi assim que a configuracao ficou sem efeito, achado A-135);
--   2. o mesmo aprovador decidindo duas vezes NAO conta duas (senao basta
--      insistir para passar);
--   3. prazo vencido fecha como 'expired' em vez de aceitar a decisao.
--
-- A contagem e por `level`: quorum de um nivel nao carrega para o proximo.
-- Nada e gravado fora da transacao: o ROLLBACK do fim desfaz usuarios, workflow
-- e solicitacoes de fixture.
--
-- pre-migration: SELECT CASE WHEN to_regprocedure('public.decide_approval_request(uuid,text,text)') IS NOT NULL THEN 1 ELSE 0 END

BEGIN;

-- Aplica o papel e o JWT de um usuario ficticio. Mesmo helper dos testes de
-- dinheiro (rls_cadeia_de_dinheiro_assertions.sql); SET LOCAL volta no ROLLBACK.
CREATE OR REPLACE FUNCTION pg_temp.assumir(p_user uuid) RETURNS void AS $f$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated', 'aud', 'authenticated')::text, true);
END;
$f$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION pg_temp.voltar() RETURNS void AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', ''::text, true);
  PERFORM set_config('role', 'postgres', true);
END;
$f$ LANGUAGE plpgsql;

-- Cria usuario de fixture sem depender do formato de `auth.users` da versao
-- instalada: descobre as colunas NOT NULL sem default e preenche por tipo.
-- `auth.users` mudou de forma entre versoes do GoTrue; insert fixo quebra.
CREATE OR REPLACE FUNCTION pg_temp.criar_usuario(p_id uuid, p_email text) RETURNS void AS $f$
DECLARE
  v_cols text := '';
  v_vals text := '';
  r record;
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = p_id) THEN
    RETURN;
  END IF;

  FOR r IN
    SELECT a.attname,
           format_type(a.atttypid, a.atttypmod) AS tipo
      FROM pg_attribute a
      JOIN pg_class c ON c.oid = a.attrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'auth'
       AND c.relname = 'users'
       AND a.attnum > 0
       AND NOT a.attisdropped
       AND a.attnotnull
       AND NOT a.atthasdef
  LOOP
    v_cols := v_cols || quote_ident(r.attname) || ',';
    v_vals := v_vals || CASE
      WHEN r.attname = 'id' THEN quote_literal(p_id)
      WHEN r.attname LIKE '%email%' THEN quote_literal(p_email)
      WHEN r.attname LIKE '%token%' THEN quote_literal('')
      WHEN r.tipo = 'uuid' THEN quote_literal(gen_random_uuid())
      WHEN r.tipo LIKE 'character%' OR r.tipo = 'text' THEN quote_literal('')
      WHEN r.tipo = 'boolean' THEN 'false'
      WHEN r.tipo LIKE 'timestamp%' THEN 'now()'
      WHEN r.tipo LIKE '%int%' OR r.tipo LIKE 'numeric%' OR r.tipo LIKE 'double%' THEN '0'
      WHEN r.tipo LIKE '%json%' THEN quote_literal('{}')
      WHEN r.tipo = 'bytea' THEN quote_literal('\\x')
      ELSE 'NULL'
    END || ',';
  END LOOP;

  EXECUTE format('INSERT INTO auth.users (%s) VALUES (%s)',
                 rtrim(v_cols, ','), rtrim(v_vals, ','));
END;
$f$ LANGUAGE plpgsql;

-- ============================================================================
-- (1) Catalogo: a defesa existe na versao viva, nao so no arquivo de migration.
-- ============================================================================
DO $t$
DECLARE
  v_sig constant text := 'public.decide_approval_request(uuid,text,text)';
  v_def text;
  v_oid oid := to_regprocedure(v_sig);
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'FAIL(237.1): decide_approval_request nao existe em producao';
  END IF;

  v_def := pg_get_functiondef(v_oid);

  IF position('required_approvers' IN v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.2): a funcao viva nao consulta required_approvers -- o quorum voltou a ser decorativo';
  END IF;

  IF position('approval_decisions' IN v_def) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.3): a funcao viva nao registra/le approval_decisions';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
     WHERE p.oid = v_oid AND p.prosecdef
  ) THEN
    RAISE EXCEPTION 'FAIL(237.4): decide_approval_request deveria ser SECURITY DEFINER';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
     WHERE p.oid = v_oid
       AND p.proconfig IS NOT NULL
       AND EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')
  ) THEN
    RAISE EXCEPTION 'FAIL(237.5): SECURITY DEFINER sem search_path fixo';
  END IF;

  -- anon nao decide aprovacao: o grant tem que estar revogado de anon e PUBLIC.
  IF has_function_privilege('anon', v_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL(237.6): anon pode executar decide_approval_request';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM aclexplode(COALESCE(
             (SELECT p.proacl FROM pg_proc p WHERE p.oid = v_oid),
             acldefault('f', (SELECT p.proowner FROM pg_proc p WHERE p.oid = v_oid))
           )) a
     WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'FAIL(237.7): PUBLIC ainda pode executar decide_approval_request';
  END IF;

  -- e o cron do prazo tem que estar agendado, senao a solicitacao vencida dorme.
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'expire-pending-approval-requests'
  ) THEN
    RAISE EXCEPTION 'FAIL(237.8): cron expire-pending-approval-requests nao esta agendado';
  END IF;
END $t$;

-- ============================================================================
-- (2)-(7) Comportamento: fixture propria, quorum de 2 aprovadores.
-- ============================================================================
DO $t$
DECLARE
  v_requester uuid := gen_random_uuid();
  v_gerente1  uuid := gen_random_uuid();
  v_gerente2  uuid := gen_random_uuid();
  v_vendedor  uuid := gen_random_uuid();
  v_wf        uuid;
  v_req_a     uuid;
  v_req_b     uuid;
  v_req_d     uuid;
  v_req_c     uuid;
  v_req_rej   uuid;
  v_ret       public.approval_requests;
  v_status    text;
  v_decisoes  integer;
  v_erro      text;
BEGIN
  PERFORM pg_temp.criar_usuario(v_requester, 'quorum-requester@example.invalid');
  PERFORM pg_temp.criar_usuario(v_gerente1,  'quorum-gerente1@example.invalid');
  PERFORM pg_temp.criar_usuario(v_gerente2,  'quorum-gerente2@example.invalid');
  PERFORM pg_temp.criar_usuario(v_vendedor,  'quorum-vendedor@example.invalid');

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_gerente1, 'manager'),
    (v_gerente2, 'admin'),
    (v_vendedor, 'salesperson')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.approval_workflows (name, workflow_type, required_approvers, is_active)
  VALUES ('quorum de teste 237', 'discount', 2, true)
  RETURNING id INTO v_wf;

  INSERT INTO public.approval_requests
    (workflow_id, requester_id, requested_value, status, current_level, expires_at)
  VALUES
    (v_wf, v_requester, 1000, 'pending', 1, now() + interval '1 day')
  RETURNING id INTO v_req_a;

  INSERT INTO public.approval_requests
    (workflow_id, requester_id, requested_value, status, current_level, expires_at)
  VALUES
    (v_wf, v_requester, 1000, 'pending', 1, now() + interval '1 day')
  RETURNING id INTO v_req_b;

  INSERT INTO public.approval_requests
    (workflow_id, requester_id, requested_value, status, current_level, expires_at)
  VALUES
    (v_wf, v_requester, 1000, 'pending', 1, now() - interval '1 hour')
  RETURNING id INTO v_req_c;

  INSERT INTO public.approval_requests
    (workflow_id, requester_id, requested_value, status, current_level, expires_at)
  VALUES
    (v_wf, v_requester, 1000, 'pending', 1, now() - interval '2 hours')
  RETURNING id INTO v_req_d;

  -- (2) Uma aprovacao de duas NAO libera.
  PERFORM pg_temp.assumir(v_gerente1);
  SELECT * INTO v_ret FROM public.decide_approval_request(v_req_a, 'approved', 'primeira aprovacao');
  PERFORM pg_temp.voltar();

  IF v_ret.status <> 'pending' THEN
    RAISE EXCEPTION 'FAIL(237.9): com required_approvers=2 a primeira aprovacao ja mudou o status para % -- quorum decorativo', v_ret.status;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions WHERE request_id = v_req_a;
  IF v_decisoes <> 1 THEN
    RAISE EXCEPTION 'FAIL(237.10): esperava 1 decisao registrada, achei %', v_decisoes;
  END IF;

  -- (3) A segunda aprovacao, de outra pessoa, libera.
  PERFORM pg_temp.assumir(v_gerente2);
  SELECT * INTO v_ret FROM public.decide_approval_request(v_req_a, 'approved', 'segunda aprovacao');
  PERFORM pg_temp.voltar();

  IF v_ret.status <> 'approved' THEN
    RAISE EXCEPTION 'FAIL(237.11): com 2 aprovacoes distintas o status deveria ser approved, veio %', v_ret.status;
  END IF;

  IF v_ret.resolved_at IS NULL THEN
    RAISE EXCEPTION 'FAIL(237.12): aprovacao concluida sem resolved_at';
  END IF;

  -- (4) O mesmo aprovador duas vezes NAO conta duas.
  PERFORM pg_temp.assumir(v_gerente1);
  PERFORM public.decide_approval_request(v_req_b, 'approved', 'unica');
  PERFORM pg_temp.voltar();

  BEGIN
    PERFORM pg_temp.assumir(v_gerente1);
    PERFORM public.decide_approval_request(v_req_b, 'approved', 'de novo');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_erro = MESSAGE_TEXT;
  END;
  PERFORM pg_temp.voltar();

  IF v_erro IS NULL THEN
    RAISE EXCEPTION 'FAIL(237.13): o mesmo aprovador conseguiu decidir duas vezes -- basta insistir para atingir o quorum';
  END IF;

  IF position('already_decided' IN COALESCE(v_erro, '')) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.14): recusou a segunda decisao pelo motivo errado: %', v_erro;
  END IF;

  SELECT status INTO v_status FROM public.approval_requests WHERE id = v_req_b;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'FAIL(237.15): duas decisoes do mesmo aprovador mudaram o status para %', v_status;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions WHERE request_id = v_req_b;
  IF v_decisoes <> 1 THEN
    RAISE EXCEPTION 'FAIL(237.16): a segunda decisao ficou gravada (% linhas)', v_decisoes;
  END IF;

  -- (5) Prazo vencido fecha como expirada, sem aceitar a decisao.
  PERFORM pg_temp.assumir(v_gerente1);
  SELECT * INTO v_ret FROM public.decide_approval_request(v_req_c, 'approved', 'tarde demais');
  PERFORM pg_temp.voltar();

  IF v_ret.status <> 'expired' THEN
    RAISE EXCEPTION 'FAIL(237.17): decisao em solicitacao vencida deveria devolver expired, veio %', v_ret.status;
  END IF;

  SELECT count(*) INTO v_decisoes FROM public.approval_decisions WHERE request_id = v_req_c;
  IF v_decisoes <> 0 THEN
    RAISE EXCEPTION 'FAIL(237.18): decisao em solicitacao vencida foi gravada (% linhas)', v_decisoes;
  END IF;

  -- (6) O cron de prazo fecha a vencida que ninguem tocou.
  PERFORM public.expire_pending_approval_requests();
  SELECT status INTO v_status FROM public.approval_requests WHERE id = v_req_d;
  IF v_status <> 'expired' THEN
    RAISE EXCEPTION 'FAIL(237.19): expire_pending_approval_requests deixou a vencida como %', v_status;
  END IF;

  -- (7) Solicitacao ja resolvida recusa nova decisao.
  v_erro := NULL;
  BEGIN
    PERFORM pg_temp.assumir(v_gerente1);
    PERFORM public.decide_approval_request(v_req_a, 'rejected', 'reabrindo');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_erro = MESSAGE_TEXT;
  END;
  PERFORM pg_temp.voltar();

  IF position('request_not_pending' IN COALESCE(v_erro, '')) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.20): decidir solicitacao ja resolvida deveria dar request_not_pending, veio %', COALESCE(v_erro, 'sucesso');
  END IF;

  -- (8) Quem nao e admin/gestor nao decide, e decisao invalida nao existe.
  v_erro := NULL;
  BEGIN
    PERFORM pg_temp.assumir(v_vendedor);
    PERFORM public.decide_approval_request(v_req_a, 'approved', 'vendedor tentando');
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_erro = MESSAGE_TEXT;
  END;
  PERFORM pg_temp.voltar();

  IF position('not_authorized' IN COALESCE(v_erro, '')) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.21): vendedor conseguiu decidir aprovacao (erro: %)', COALESCE(v_erro, 'nenhum');
  END IF;

  v_erro := NULL;
  BEGIN
    PERFORM pg_temp.assumir(v_gerente1);
    PERFORM public.decide_approval_request(v_req_b, 'talvez', NULL);
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_erro = MESSAGE_TEXT;
  END;
  PERFORM pg_temp.voltar();

  IF position('invalid_decision' IN COALESCE(v_erro, '')) = 0 THEN
    RAISE EXCEPTION 'FAIL(237.22): decisao fora de approved/rejected foi aceita (erro: %)', COALESCE(v_erro, 'nenhum');
  END IF;

  -- (9) Rejeicao encerra na hora, sem esperar quorum. Unica propriedade que
  -- vivia em approval_quorum_assertions.sql e que faltava aqui.
  -- Fixture propria: decide_approval_request recusa 'already_decided' quando
  -- aquele mesmo aprovador ja votou naquela solicitacao (guarda por
  -- approval_decisions, nao por status). v_gerente1 ja votou em v_req_b no
  -- caso (6), entao reusar v_req_b aqui prova a guarda errada. O arquivo
  -- original tinha uma requisicao pendente e sem voto neste ponto.
  INSERT INTO public.approval_requests
    (workflow_id, requester_id, requested_value, status, current_level, expires_at)
  VALUES
    (v_wf, v_requester, 1000, 'pending', 1, now() + interval '1 day')
  RETURNING id INTO v_req_rej;

  PERFORM pg_temp.assumir(v_gerente1);
  PERFORM public.decide_approval_request(v_req_rej, 'rejected', 'sem condicao comercial');
  PERFORM pg_temp.voltar();

  SELECT status INTO v_status FROM public.approval_requests WHERE id = v_req_rej;
  IF v_status <> 'rejected' THEN
    RAISE EXCEPTION 'FAIL(237.23): rejeicao com um voto deixou a solicitacao como %, esperado rejected', v_status;
  END IF;
END $t$;

ROLLBACK;
