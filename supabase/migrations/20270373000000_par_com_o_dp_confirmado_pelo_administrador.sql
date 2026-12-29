-- types-drift: pre-migration
-- O par entre a pessoa do Departamento Pessoal e o login daqui passa a ser confirmado pelo administrador.
--
-- Contrato: ECOSSISTEMA-COORDENACAO/INTEGRACAO/acesso-por-colaborador.md (27/12/2026). Antes, o e-mail igual ligava
-- sozinho.
--
-- 1. colaborador.criado, colaborador.atualizado e colaborador.desligado ficam em private.colaborador_dp. O aviso
--    mais velho nao desfaz o mais novo. Sem par confirmado, nada muda aqui: nem acesso, nem comissao.
-- 2. O sistema sugere: e-mail igual e sugestao forte, nome igual e fraca. O administrador confirma cada par, sempre.
--    Um login para uma pessoa. Desfazer pede motivo, devolve o acesso que o par errado tirou, e tudo fica na trilha.
-- 3. Desligado, ou ativo = false: bloqueia o login e encerra as sessoes, pelo mesmo caminho e com as mesmas travas de
--    20270367000000 (o unico administrador nunca e bloqueado). ativo = true de novo devolve o acesso que o desligamento tirou, e
--    so esse: quem o DP tirou do Champions e segue empregado so volta quando o DP devolver o Champions. E devolucao do
--    Champions nao vale para quem segue desligado. Nos dois casos o administrador e avisado.
-- 4. Desligado sem par, ou com o Champions retirado sem par, nao passa em silencio: o administrador e avisado, com a
--    sugestao, e a pessoa fica no alto da lista ate alguem resolver.
-- 5. Aviso que nao diz se a pessoa esta ativa mantem o que ja se sabia.
-- Quem tem login e nao tem par continua entrando; aparece na lista.
--
-- Nenhum vinculo existe hoje, entao nada muda nos que ja estao no banco.
--
-- Rollback: recriar private.dp_tratar_evento, private.acesso_aplicar e public.eventos_tratador_do_sistema do
-- schema.sql anterior; DROP das funcoes criadas aqui. As tabelas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS private.colaborador_dp (
  dp_colaborador_id text PRIMARY KEY,
  nome              text,
  email_corporativo text,
  cargo             text,
  ativo             boolean NOT NULL,
  atualizado_em     timestamptz NOT NULL,
  evento_id         uuid NOT NULL,
  auth_user_id      uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmado_por    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmado_em     timestamptz
);
COMMENT ON TABLE private.colaborador_dp IS 'Pessoas que o Departamento Pessoal mandou e o login de cada uma aqui, quando o administrador confirmou. O DP e o dono dos dados da pessoa.';
CREATE TABLE IF NOT EXISTS private.colaborador_dp_trilha (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dp_colaborador_id text NOT NULL,
  acao              text NOT NULL CHECK (acao IN ('confirmado', 'desfeito')),
  auth_user_id      uuid,
  salesperson_id    uuid,
  motivo            text,
  feito_por         uuid,
  feito_em          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS colaborador_dp_trilha_por_pessoa ON private.colaborador_dp_trilha (dp_colaborador_id, feito_em DESC);
ALTER TABLE private.colaborador_dp ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.colaborador_dp_trilha ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.colaborador_dp, private.colaborador_dp_trilha FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------ 1. a pessoa chega
-- O login sugerido: e-mail igual (forte) ou nome igual (fraca). Nunca liga sozinho.
CREATE OR REPLACE FUNCTION private.colaborador_dp_sugestao(p_dp text)
RETURNS TABLE (salesperson_id uuid, auth_user_id uuid, nome text, email text, forca text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH alvos AS (
    SELECT s.id AS sp, s.auth_user_id AS uid, s.name AS nome, COALESCE(u.email, s.email) AS email, s.email AS email2 FROM public.salespeople s LEFT JOIN auth.users u ON u.id = s.auth_user_id
     WHERE NOT EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = s.id)
    UNION ALL
    SELECT NULL, u.id, NULL, u.email, NULL FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id)
  )
  SELECT a.sp, a.uid, COALESCE(a.nome, a.email), a.email, f.forca
    FROM private.colaborador_dp c, alvos a,
         LATERAL (SELECT CASE WHEN c.email_corporativo IN (lower(a.email), lower(a.email2)) THEN 'email'
                              WHEN lower(btrim(c.nome)) = lower(btrim(a.nome)) THEN 'nome' END AS forca) f
   WHERE c.dp_colaborador_id = p_dp AND f.forca IS NOT NULL
     AND (a.uid IS NULL OR NOT EXISTS (SELECT 1 FROM private.colaborador_dp x WHERE x.auth_user_id = a.uid))
   ORDER BY (f.forca = 'email') DESC, (a.uid IS NULL), a.email LIMIT 1
$$;

-- Bloqueia ou devolve o acesso de quem tem par, pelo caminho que ja existe.
CREATE OR REPLACE FUNCTION private.colaborador_dp_acesso(p_dp text, p_acao text, p_motivo text, p_sempre boolean DEFAULT false)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ultima text;
  v_id     uuid := gen_random_uuid();
BEGIN
  -- So o que o cadastro fez com este login: a retirada do Champions que o DP mandou a parte nao e desfeita por aqui.
  SELECT a.acao INTO v_ultima FROM private.acesso_dp a JOIN private.colaborador_dp c ON c.dp_colaborador_id = a.dp_colaborador_id
   WHERE a.dp_colaborador_id = p_dp AND a.origem = 'cadastro' AND (a.auth_user_id IS NULL OR a.auth_user_id = c.auth_user_id)
     AND NOT (p_acao = 'revogar' AND a.resultado IS NOT DISTINCT FROM 'sem_conta')
   ORDER BY a.ocorrido_em DESC, a.evento_id DESC LIMIT 1;
  -- Ativo e nunca bloqueado, ou ja bloqueado: nada a fazer.
  IF NOT p_sempre AND COALESCE(v_ultima, 'provisionar') = p_acao THEN
    RETURN 'sem_mudanca';
  END IF;
  -- Vale de agora: a ordem dos avisos do DP ja foi conferida ao receber.
  INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em, origem) VALUES (v_id, p_dp, p_acao, now(), p_motivo, clock_timestamp(), 'cadastro');
  PERFORM private.acesso_aplicar();
  RETURN (SELECT a.resultado FROM private.acesso_dp a WHERE a.evento_id = v_id);
END;
$$;

-- Perdeu o acesso no DP e ainda nao tem par: so gente resolve. Uma vez por pessoa e por motivo; quem nunca teve login aqui nao interessa.
CREATE OR REPLACE FUNCTION private.colaborador_dp_avisar_sem_par(p_dp text, p_motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  s record;
BEGIN
  SELECT * INTO s FROM private.colaborador_dp_sugestao(p_dp);
  IF s.forca IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.notifications n WHERE n.type = 'dp_desligado_sem_par' AND n.metadata->>'dp_colaborador_id' = p_dp AND n.metadata->>'motivo' = p_motivo) THEN
    INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
    SELECT r.user_id, 'dp_desligado_sem_par', 'security', 'critical',
           CASE p_motivo WHEN 'desligado' THEN 'Pessoa desligada no Departamento Pessoal ainda sem par aqui' ELSE 'O Departamento Pessoal retirou o acesso de quem ainda esta sem par aqui' END,
           'O login sugerido e ' || COALESCE(s.nome, s.email) || '. Confirme o par para o acesso ser retirado.', '/configuracoes?tab=colaboradores-dp',
           jsonb_build_object('dp_colaborador_id', p_dp, 'motivo', p_motivo) FROM public.user_roles r WHERE r.role::text = 'admin';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION private.colaborador_dp_receber(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e        public.evento_inbox%ROWTYPE;
  c        private.colaborador_dp%ROWTYPE;
  v_dp     text;
  v_quando timestamptz;
  v_ativo  boolean;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  v_dp := btrim(e.ids->>'dp_colaborador_id');
  -- O mesmo de private.acesso_aplicar: dois avisos da mesma pessoa, um de cada vez.
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));
  v_quando := LEAST(COALESCE((e.dados->>'atualizado_em')::timestamptz, e.ocorrido_em, clock_timestamp()), clock_timestamp());
  v_ativo := e.tipo <> 'colaborador.desligado' AND COALESCE((e.dados->>'ativo')::boolean, lower(NULLIF(btrim(COALESCE(e.dados->>'status', '')), '')) <> 'desligado',
               (SELECT x.ativo FROM private.colaborador_dp x WHERE x.dp_colaborador_id = v_dp), true);

  INSERT INTO private.colaborador_dp AS x (dp_colaborador_id, nome, email_corporativo, cargo, ativo, atualizado_em, evento_id)
  VALUES (v_dp, left(NULLIF(btrim(COALESCE(e.dados->>'nome_social', e.dados->>'nome', '')), ''), 200), lower(NULLIF(btrim(COALESCE(e.dados->>'email_corporativo', '')), '')),
          left(NULLIF(btrim(COALESCE(e.dados->>'cargo', '')), ''), 200), v_ativo, v_quando, e.evento_id)
  ON CONFLICT (dp_colaborador_id) DO UPDATE
    SET nome = COALESCE(EXCLUDED.nome, x.nome), email_corporativo = COALESCE(EXCLUDED.email_corporativo, x.email_corporativo), cargo = COALESCE(EXCLUDED.cargo, x.cargo),
        ativo = EXCLUDED.ativo, atualizado_em = EXCLUDED.atualizado_em, evento_id = EXCLUDED.evento_id
    -- Mesma hora: vale o desligamento.
    WHERE EXCLUDED.atualizado_em > x.atualizado_em OR (EXCLUDED.atualizado_em = x.atualizado_em AND x.ativo AND NOT EXCLUDED.ativo)
  RETURNING x.* INTO c;
  IF c.dp_colaborador_id IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'aviso_antigo');
  END IF;

  IF c.confirmado_em IS NOT NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'acesso', private.colaborador_dp_acesso(v_dp, CASE WHEN v_ativo THEN 'provisionar' ELSE 'revogar' END, CASE WHEN v_ativo THEN 'ativo no DP' ELSE 'desligado no DP' END));
  END IF;
  IF NOT v_ativo THEN
    PERFORM private.colaborador_dp_avisar_sem_par(v_dp, 'desligado');
  ELSIF private.acesso_retirada_em_vigor(v_dp, now()) IS NOT NULL THEN
    PERFORM private.colaborador_dp_avisar_sem_par(v_dp, 'retirada');
  END IF;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'par', 'aguardando');
END;
$$;

-- ------------------------------------------------------------------ 2. o administrador confirma
CREATE OR REPLACE FUNCTION public.colaborador_dp_listar()
RETURNS TABLE (dp_colaborador_id text, nome text, email_corporativo text, cargo text, ativo boolean, situacao text,
               login_id uuid, vendedor_id uuid, login_nome text, sugestao_login_id uuid, sugestao_vendedor_id uuid, sugestao_nome text, sugestao_forca text, confirmado_em timestamptz)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT c.dp_colaborador_id, c.nome, c.email_corporativo, c.cargo, c.ativo,
         CASE WHEN c.confirmado_em IS NOT NULL THEN 'confirmado' WHEN NOT c.ativo AND g.forca IS NOT NULL THEN 'desligado_sem_par' WHEN f.fora AND g.forca IS NOT NULL THEN 'retirado_sem_par' ELSE 'aguardando_par' END,
         c.auth_user_id, v.sp, COALESCE(v.nome, u.email::text), g.auth_user_id, g.salesperson_id, g.nome, g.forca, c.confirmado_em
    FROM private.colaborador_dp c
    LEFT JOIN auth.users u ON u.id = c.auth_user_id
    LEFT JOIN LATERAL (SELECT s.id AS sp, s.name AS nome FROM private.vendedor_dp d JOIN public.salespeople s ON s.id = d.salesperson_id WHERE d.dp_colaborador_id = c.dp_colaborador_id ORDER BY s.id LIMIT 1) v ON true
    LEFT JOIN LATERAL (SELECT * FROM private.colaborador_dp_sugestao(c.dp_colaborador_id) WHERE c.confirmado_em IS NULL) g ON true
    LEFT JOIN LATERAL (SELECT NOT c.ativo OR private.acesso_retirada_em_vigor(c.dp_colaborador_id, now()) IS NOT NULL AS fora) f ON true
   ORDER BY (c.confirmado_em IS NULL AND f.fora AND g.forca IS NOT NULL) DESC, (c.confirmado_em IS NULL) DESC, c.nome;
END;
$$;

-- Logins e vendedores ainda sem par, para escolher na tela.
CREATE OR REPLACE FUNCTION public.colaborador_dp_sem_par()
RETURNS TABLE (login_id uuid, vendedor_id uuid, nome text, email text, vendedor_ativo boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador ve os pares com o Departamento Pessoal.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT s.auth_user_id, s.id, s.name, COALESCE(u.email::text, s.email), s.is_active FROM public.salespeople s LEFT JOIN auth.users u ON u.id = s.auth_user_id
   WHERE NOT s.eh_teste AND NOT EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = s.id)
  UNION ALL
  SELECT u.id, NULL, u.email::text, u.email::text, NULL FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id) AND NOT EXISTS (SELECT 1 FROM private.colaborador_dp c WHERE c.auth_user_id = u.id)
   ORDER BY 3;
END;
$$;

CREATE OR REPLACE FUNCTION public.colaborador_dp_confirmar(p_dp_colaborador_id text, p_vendedor_id uuid DEFAULT NULL, p_login_id uuid DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c       private.colaborador_dp%ROWTYPE;
  v_login uuid := p_login_id;
  v_vale  uuid;
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador confirma o par.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO c FROM private.colaborador_dp WHERE dp_colaborador_id = p_dp_colaborador_id FOR UPDATE;
  IF c.dp_colaborador_id IS NULL THEN
    RAISE EXCEPTION '[COLABORADOR_NAO_ENCONTRADO] O Departamento Pessoal ainda nao mandou esta pessoa.' USING ERRCODE = 'PT404';
  END IF;
  IF p_vendedor_id IS NOT NULL THEN
    SELECT COALESCE(v_login, s.auth_user_id) INTO v_login FROM public.salespeople s WHERE s.id = p_vendedor_id;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor_id AND s.auth_user_id IS DISTINCT FROM v_login AND s.auth_user_id IS NOT NULL) THEN
      RAISE EXCEPTION '[VENDEDOR_INVALIDO] O vendedor nao existe, ou tem outro login.' USING ERRCODE = '22023';
    END IF;
  ELSIF v_login IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_login) THEN
    RAISE EXCEPTION '[ESCOLHA_O_LOGIN] Escolha o vendedor ou o login desta pessoa.' USING ERRCODE = '22023';
  END IF;
  -- Um login para uma pessoa, e uma pessoa para um login.
  IF EXISTS (SELECT 1 FROM private.colaborador_dp x WHERE x.auth_user_id = v_login AND x.dp_colaborador_id <> p_dp_colaborador_id)
     OR EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = p_vendedor_id AND v.dp_colaborador_id <> p_dp_colaborador_id)
     OR (c.auth_user_id IS NOT NULL AND v_login IS NOT NULL AND c.auth_user_id <> v_login) THEN
    RAISE EXCEPTION '[JA_TEM_PAR] Este login ou esta pessoa ja tem par. Desfaca o outro antes, com o motivo.' USING ERRCODE = '22023';
  END IF;

  UPDATE private.colaborador_dp SET auth_user_id = COALESCE(v_login, auth_user_id), confirmado_por = auth.uid(), confirmado_em = COALESCE(confirmado_em, now()) WHERE dp_colaborador_id = p_dp_colaborador_id;
  IF p_vendedor_id IS NOT NULL THEN
    INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em) VALUES (p_vendedor_id, p_dp_colaborador_id, c.evento_id, c.atualizado_em) ON CONFLICT (salesperson_id) DO NOTHING;
  END IF;
  INSERT INTO private.colaborador_dp_trilha (dp_colaborador_id, acao, auth_user_id, salesperson_id, feito_por) VALUES (p_dp_colaborador_id, 'confirmado', v_login, p_vendedor_id, auth.uid());
  -- Quem ja chegou desligado perde o acesso assim que o par e confirmado.
  IF NOT c.ativo THEN
    RETURN private.colaborador_dp_acesso(p_dp_colaborador_id, 'revogar', 'desligado no DP, par confirmado depois', true);
  END IF;
  -- E a retirada do Champions que chegou antes do par passa a valer para este login.
  v_vale := private.acesso_retirada_em_vigor(p_dp_colaborador_id, now());
  IF v_vale IS NOT NULL THEN
    UPDATE private.acesso_dp SET aplicado_em = NULL, resultado = NULL WHERE evento_id = v_vale;
    PERFORM private.acesso_aplicar();
    RETURN (SELECT a.resultado FROM private.acesso_dp a WHERE a.evento_id = v_vale);
  END IF;
  RETURN 'confirmado';
END;
$$;

CREATE OR REPLACE FUNCTION public.colaborador_dp_desfazer(p_dp_colaborador_id text, p_motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c private.colaborador_dp%ROWTYPE;
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador desfaz o par.' USING ERRCODE = '42501';
  ELSIF length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que o par esta errado.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO c FROM private.colaborador_dp WHERE dp_colaborador_id = p_dp_colaborador_id AND confirmado_em IS NOT NULL FOR UPDATE;
  IF c.dp_colaborador_id IS NULL THEN
    RAISE EXCEPTION '[SEM_PAR] Esta pessoa nao tem par confirmado.' USING ERRCODE = 'PT404';
  END IF;
  INSERT INTO private.colaborador_dp_trilha (dp_colaborador_id, acao, auth_user_id, salesperson_id, motivo, feito_por)
  SELECT c.dp_colaborador_id, 'desfeito', c.auth_user_id, v.salesperson_id, btrim(p_motivo), auth.uid() FROM (SELECT 1) um LEFT JOIN private.vendedor_dp v ON v.dp_colaborador_id = c.dp_colaborador_id;
  -- Par errado bloqueou o login de outra pessoa: o acesso que este par tirou volta antes de soltar. Os avisos do DP sobre a
  -- pessoa continuam valendo, e pegam o login certo quando o par certo for confirmado.
  IF (SELECT a.resultado = 'bloqueado' FROM private.acesso_dp a WHERE a.dp_colaborador_id = c.dp_colaborador_id AND a.auth_user_id IS NOT DISTINCT FROM c.auth_user_id
         AND a.resultado IN ('bloqueado', 'liberado') ORDER BY a.aplicado_em DESC, a.ocorrido_em DESC LIMIT 1) THEN
    UPDATE public.salespeople SET is_active = true WHERE NOT is_active AND id IN (SELECT v.salesperson_id FROM private.vendedor_dp v WHERE v.dp_colaborador_id = c.dp_colaborador_id);
    UPDATE auth.users SET banned_until = NULL, updated_at = now() WHERE id = c.auth_user_id AND banned_until IS NOT NULL;
    INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em, aplicado_em, auth_user_id, resultado, origem)
    VALUES (gen_random_uuid(), c.dp_colaborador_id, 'provisionar', now(), 'par desfeito', clock_timestamp(), clock_timestamp(), c.auth_user_id, 'liberado', 'par');
  END IF;
  DELETE FROM private.vendedor_dp WHERE dp_colaborador_id = c.dp_colaborador_id;
  UPDATE private.colaborador_dp SET auth_user_id = NULL, confirmado_por = NULL, confirmado_em = NULL WHERE dp_colaborador_id = c.dp_colaborador_id;
END;
$$;
COMMENT ON FUNCTION public.colaborador_dp_confirmar(text, uuid, uuid) IS 'Administrador confirma qual login e qual vendedor sao daquela pessoa do Departamento Pessoal.';
COMMENT ON FUNCTION public.colaborador_dp_desfazer(text, text) IS 'Administrador desfaz um par errado, com motivo. O acesso que este par tirou volta.';

-- Igual a que esta no ar, sem ligar pelo e-mail: a pessoa espera o par.
CREATE OR REPLACE FUNCTION private.dp_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e      public.evento_inbox%ROWTYPE;
  v_dp   text;
  v_regra text;
  v_completo boolean;
  v_abertura boolean;
  v_n    integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  -- A assinatura ja prova quem mandou; percentual e vinculo so valem vindos do DP.
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  IF v_dp IS NULL THEN
    RAISE EXCEPTION 'evento_sem_colaborador: ids.dp_colaborador_id ausente';
  END IF;

  IF e.tipo = 'comissao.percentual.definido' THEN
    v_regra := COALESCE(NULLIF(btrim(e.dados->>'regra_id'), ''), NULLIF(btrim(e.ids->>'dp_comissao_regra_id'), ''),
                        NULLIF(btrim(e.dados->>'origem'), ''), 'sem_regra');
    v_completo := e.dados->>'percentual' IS NOT NULL AND e.dados->>'vigencia_inicio' IS NOT NULL;
    IF NOT v_completo AND e.dados->>'vigencia_fim' IS NULL THEN
      RAISE EXCEPTION 'percentual_incompleto: faltam percentual e vigencia_inicio, ou a data do fim';
    END IF;
    v_abertura := EXISTS (SELECT 1 FROM private.comissao_percentual_dp c
                           WHERE c.dp_colaborador_id = v_dp AND c.regra = v_regra AND c.percentual IS NOT NULL);
    -- Sem identificar a regra nao ha abertura futura a esperar: fica registrado como erro.
    IF NOT v_completo AND NOT v_abertura AND v_regra = 'sem_regra' THEN
      RAISE EXCEPTION 'encerramento_sem_regra: o aviso nao diz qual regra termina';
    END IF;
    INSERT INTO private.comissao_percentual_dp
      (evento_id, dp_colaborador_id, regra, percentual, vigencia_inicio, vigencia_fim, origem, ocorrido_em)
    VALUES (e.evento_id, v_dp, v_regra,
            CASE WHEN v_completo THEN (e.dados->>'percentual')::numeric END,
            CASE WHEN v_completo THEN (e.dados->>'vigencia_inicio')::date END,
            (e.dados->>'vigencia_fim')::date, e.dados->>'origem',
            COALESCE((e.dados->>'definido_em')::timestamptz, e.ocorrido_em, now()))
    ON CONFLICT (evento_id) DO NOTHING;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
      'percentual', CASE WHEN v_n = 1 THEN 'gravado' ELSE 'ja_existia' END,
      'aguarda_abertura', NOT v_completo AND NOT v_abertura,
      'vendedor_ligado', EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.dp_colaborador_id = v_dp));
  END IF;

  RETURN private.colaborador_dp_receber(p_evento_id);
END;
$function$;

-- Igual a de 20270367000000, com o par confirmado e o cadastro.
CREATE OR REPLACE FUNCTION private.acesso_aplicar(p_agora timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  a       private.acesso_dp%ROWTYPE;
  v_sp    uuid;
  v_uid   uuid;
  v_fez   text;
  v_nome  text;
  v_vale  uuid;
  v_fora  boolean;
  v_n     integer := 0;
BEGIN
  -- Dois avisos da mesma pessoa ao mesmo tempo, ou dois administradores no mesmo instante, um de cada vez.
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));
  FOR a IN SELECT * FROM private.acesso_dp WHERE aplicado_em IS NULL AND vale_de <= p_agora ORDER BY ocorrido_em, vale_de, evento_id FOR UPDATE LOOP
    v_sp := NULL; v_uid := NULL; v_nome := NULL;
    -- O par confirmado pelo administrador: um login, e o cadastro (ou os cadastros) de vendedor da pessoa.
    SELECT v.sp, COALESCE(c.uid, v.uid), COALESCE(c.nome, v.nome) INTO v_sp, v_uid, v_nome
      FROM (SELECT 1) um
      LEFT JOIN LATERAL (SELECT x.auth_user_id AS uid, x.nome FROM private.colaborador_dp x WHERE x.dp_colaborador_id = a.dp_colaborador_id AND x.confirmado_em IS NOT NULL) c ON true
      LEFT JOIN LATERAL (SELECT s.id AS sp, s.auth_user_id AS uid, s.name AS nome FROM private.vendedor_dp d JOIN public.salespeople s ON s.id = d.salesperson_id
                          WHERE d.dp_colaborador_id = a.dp_colaborador_id ORDER BY (s.auth_user_id IS NULL), s.id LIMIT 1) v ON true;
    -- quem nao e vendedor traz o vinculo no proprio login
    IF v_uid IS NULL THEN
      SELECT u.id INTO v_uid FROM auth.users u WHERE u.raw_app_meta_data->>'dp_colaborador_id' = a.dp_colaborador_id ORDER BY u.created_at LIMIT 1;
    END IF;

    v_vale := private.acesso_retirada_em_vigor(a.dp_colaborador_id, p_agora);
    v_fora := EXISTS (SELECT 1 FROM private.colaborador_dp x WHERE x.dp_colaborador_id = a.dp_colaborador_id AND x.confirmado_em IS NOT NULL AND NOT x.ativo);
    IF a.acao = 'revogar' AND ((a.origem = 'acesso' AND v_vale IS DISTINCT FROM a.evento_id) OR (a.origem <> 'acesso' AND NOT v_fora)) THEN
      v_fez := 'superado';
    ELSIF a.acao = 'provisionar' AND (v_vale IS NOT NULL OR v_fora) THEN
      -- Mais velha que a retirada: superada. Senao e duvida, ou uma retirada de outra origem, e o administrador e avisado.
      v_fez := CASE WHEN a.origem = 'acesso' AND NOT v_fora AND a.ocorrido_em < (SELECT r.ocorrido_em FROM private.acesso_dp r WHERE r.evento_id = v_vale) THEN 'superado' ELSE 'retirada_vale' END;
    ELSIF a.acao = 'provisionar' AND EXISTS (SELECT 1 FROM private.acesso_dp n WHERE n.dp_colaborador_id = a.dp_colaborador_id AND n.acao = 'provisionar' AND n.origem = a.origem
                AND n.vale_de <= p_agora AND (n.ocorrido_em, n.evento_id) > (a.ocorrido_em, a.evento_id)) THEN
      v_fez := 'superado';
    ELSIF v_sp IS NULL AND v_uid IS NULL THEN
      v_fez := 'sem_conta';
      IF a.acao = 'revogar' THEN
        PERFORM private.colaborador_dp_avisar_sem_par(a.dp_colaborador_id, 'retirada');
      END IF;
    ELSIF a.acao = 'revogar' AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v_uid AND r.role::text = 'admin')
          AND NOT private.ha_outro_administrador(v_uid, p_agora) THEN
      v_fez := 'unico_administrador';
    ELSIF a.acao = 'revogar' THEN
      v_fez := 'bloqueado';
      UPDATE public.salespeople SET is_active = false WHERE is_active AND id IN (SELECT v.salesperson_id FROM private.vendedor_dp v WHERE v.dp_colaborador_id = a.dp_colaborador_id);
      UPDATE auth.users SET banned_until = p_agora + interval '100 years', updated_at = p_agora WHERE id = v_uid;
      DELETE FROM auth.sessions WHERE user_id = v_uid;
    ELSE
      v_fez := 'liberado';
      UPDATE public.salespeople SET is_active = true WHERE NOT is_active AND id IN (SELECT v.salesperson_id FROM private.vendedor_dp v WHERE v.dp_colaborador_id = a.dp_colaborador_id);
      UPDATE auth.users SET banned_until = NULL, updated_at = p_agora WHERE id = v_uid AND banned_until IS NOT NULL;
    END IF;

    -- O do unico administrador continua a aplicar, e so avisa na primeira vez.
    UPDATE private.acesso_dp SET aplicado_em = CASE WHEN v_fez <> 'unico_administrador' THEN p_agora END, salesperson_id = v_sp, auth_user_id = v_uid, resultado = v_fez
     WHERE evento_id = a.evento_id;
    CONTINUE WHEN v_fez = 'unico_administrador' AND a.resultado = v_fez;
    IF v_fez IN ('bloqueado', 'liberado', 'unico_administrador', 'retirada_vale') OR (v_fez = 'sem_conta' AND a.acao = 'provisionar') THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      SELECT r.user_id, 'acesso_dp', 'security', CASE v_fez WHEN 'unico_administrador' THEN 'critical' WHEN 'retirada_vale' THEN 'high' ELSE 'medium' END,
             CASE v_fez WHEN 'bloqueado' THEN 'Acesso retirado pelo Departamento Pessoal' WHEN 'liberado' THEN 'Acesso devolvido pelo Departamento Pessoal'
                        WHEN 'sem_conta' THEN 'Departamento Pessoal pediu acesso para quem ainda nao tem conta'
                        WHEN 'retirada_vale' THEN 'O acesso nao foi devolvido: ha uma retirada que continua valendo'
                        ELSE 'O Departamento Pessoal pediu para retirar o acesso do unico administrador' END,
             CASE v_fez WHEN 'sem_conta' THEN 'Crie a conta no login do ecossistema. Colaborador ' || a.dp_colaborador_id
                        WHEN 'unico_administrador' THEN 'Nada foi feito: sem ele, ninguem administra o sistema. Quando houver outro administrador, o acesso sai sozinho.'
                        WHEN 'retirada_vale' THEN COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id) || ' continua sem acesso. Confirme com o Departamento Pessoal: se for para entrar, ele libera o Champions de novo.'
                        ELSE COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id) END
               || CASE WHEN v_fez = 'bloqueado' AND EXISTS (SELECT 1 FROM private.acesso_dp p WHERE p.dp_colaborador_id = a.dp_colaborador_id AND p.origem = 'acesso' AND p.acao = 'provisionar' AND p.ocorrido_em >= a.ocorrido_em)
                       THEN '. Ha uma devolucao mais nova, dada antes de esta retirada comecar: confirme com o Departamento Pessoal.' ELSE '' END,
             '/configuracoes', jsonb_build_object('evento_id', a.evento_id, 'dp_colaborador_id', a.dp_colaborador_id, 'resultado', v_fez)
        FROM public.user_roles r WHERE r.role::text = 'admin';
    END IF;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- Igual a que esta no ar, com colaborador.desligado.
CREATE OR REPLACE FUNCTION public.eventos_tratador_do_sistema(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e         public.evento_inbox%rowtype;
  v_ref     text;
  v_sessao  text;
  v_cliente uuid;
  v_status  text;
  v_seg     int;
  v_agente  text;
  v_quando  timestamptz;
  v_texto   text;
  v_n       int;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  if e.tipo = 'ligacao.registrada' then
    if coalesce(e.dados->>'origem_sistema', '') <> 'champions' then
      return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
                                'ignorado', 'ligacao_de_outro_sistema');
    end if;

    v_ref    := nullif(btrim(coalesce(e.ids->>'origem_registro_id', '')), '');
    v_sessao := nullif(btrim(coalesce(e.ids->>'hello_call_session_id', '')), '');
    if v_sessao is null then
      raise exception 'ligacao_sem_sessao: ids.hello_call_session_id ausente';
    end if;
    if v_ref is null then
      raise exception 'ligacao_sem_cliente: ids.origem_registro_id ausente';
    end if;
    if v_ref !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'ligacao_cliente_invalido: ids.origem_registro_id nao e uuid';
    end if;
    select c.id into v_cliente from public.clients c where c.id = v_ref::uuid;
    if v_cliente is null then
      raise exception 'ligacao_cliente_inexistente: %', v_ref;
    end if;

    v_status := e.dados->>'status';
    v_seg    := greatest(coalesce((e.dados->>'duracao_segundos')::int, 0), 0);
    v_agente := nullif(btrim(coalesce(e.dados->>'agente', '')), '');
    v_quando := coalesce((e.dados->>'encerrada_em')::timestamptz, e.ocorrido_em, now());
    v_texto := 'Ligação pelo Hello: '
      || case v_status
           when 'completed' then 'atendida'
           when 'missed' then 'não atendida'
           when 'abandoned' then 'abandonada'
           else coalesce(v_status, 'encerrada')
         end
      || case when v_seg > 0 then ' (' || (v_seg / 60) || ' min ' || (v_seg % 60) || ' s)' else '' end
      || case when v_agente is not null then ' · ' || v_agente else '' end;

    insert into public.client_interactions (client_id, user_id, type, content, metadata, created_at)
    values (
      v_cliente, null, 'call', v_texto,
      jsonb_strip_nulls(jsonb_build_object(
        'fonte', 'hello',
        'evento_id', e.evento_id::text,
        'hello_call_session_id', v_sessao,
        'telefone', e.dados->>'telefone',
        'status', v_status,
        'direcao', e.dados->>'direcao',
        'duracao_segundos', v_seg,
        'agente', v_agente,
        'outcome', case when v_status = 'completed' then 'neutral' else 'no_answer' end
      )),
      v_quando
    )
    on conflict ((metadata->>'hello_call_session_id')) where metadata ? 'hello_call_session_id'
    do nothing;
    get diagnostics v_n = row_count;

    return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cliente_id', v_cliente,
                              'interacao', case when v_n = 1 then 'criada' else 'ja_existia' end);
  end if;

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if e.tipo = 'cliente.respondeu' then
    return private.cliente_respondeu_tratar(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

REVOKE ALL ON FUNCTION private.colaborador_dp_sugestao(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.colaborador_dp_acesso(text, text, text, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.colaborador_dp_receber(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.colaborador_dp_avisar_sem_par(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.dp_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.acesso_aplicar(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.eventos_tratador_do_sistema(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.colaborador_dp_listar() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.colaborador_dp_sem_par() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.colaborador_dp_confirmar(text, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.colaborador_dp_desfazer(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.colaborador_dp_sugestao(text), private.colaborador_dp_acesso(text, text, text, boolean), private.colaborador_dp_receber(uuid), private.colaborador_dp_avisar_sem_par(text, text),
  private.acesso_aplicar(timestamptz), public.eventos_tratador_do_sistema(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.colaborador_dp_listar(), public.colaborador_dp_sem_par(), public.colaborador_dp_confirmar(text, uuid, uuid), public.colaborador_dp_desfazer(text, text) TO authenticated, service_role;

COMMIT;
