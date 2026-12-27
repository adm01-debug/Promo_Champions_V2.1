-- types-drift: pre-migration
-- O acesso ao Champions passa a seguir o aviso do Departamento Pessoal.
--
-- 1. acesso.revogar: na data de inicio, a conta da pessoa e bloqueada (nao entra), as sessoes abertas terminam e o
--    cadastro de vendedor fica inativo. O que ela ja tinha aberto para na chamada seguinte (20270357000000).
-- 2. acesso.provisionar: devolve o acesso a quem ja tem conta aqui. Nao cria conta: quem ainda nao tem fica
--    registrado, e o administrador e avisado.
-- 3. Vale o aviso de vigencia mais nova. Aviso para outro sistema e registrado e ignorado.
-- 4. O unico administrador nunca e bloqueado: ele e avisado uma vez para cadastrar outro, e o aviso do DP fica
--    esperando. Assim que houver outro, vale. So conta como "outro" quem consegue entrar e nao e conta de teste.
-- 5. Tudo fica em private.acesso_dp. Nenhuma conta, papel, cliente, pedido ou historico e apagado.
--
-- Nenhuma conta muda agora: o Champions so age quando o aviso chegar.
--
-- Rollback: recriar public.eventos_tratador_do_sistema e private.conta_desativada de antes; SELECT
-- cron.alter_job(jobid, active := false) FROM cron.job WHERE jobname = 'acesso-dp-aplicar-15min'. A tabela pode
-- ficar. Conta bloqueada por engano: acesso.provisionar, ou UPDATE auth.users SET banned_until = NULL e
-- salespeople.is_active = true para aquela pessoa.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS private.acesso_dp (
  evento_id         uuid PRIMARY KEY,
  dp_colaborador_id text NOT NULL,
  acao              text NOT NULL CHECK (acao IN ('revogar', 'provisionar')),
  vale_de           timestamptz NOT NULL,
  motivo            text,
  ocorrido_em       timestamptz NOT NULL,
  recebido_em       timestamptz NOT NULL DEFAULT now(),
  aplicado_em       timestamptz,
  salesperson_id    uuid,
  auth_user_id      uuid,
  resultado         text CHECK (resultado IN ('bloqueado', 'liberado', 'sem_conta', 'superado', 'unico_administrador'))
);
COMMENT ON TABLE private.acesso_dp IS 'Avisos de acesso do Departamento Pessoal e o que o Champions fez com cada um.';
CREATE INDEX IF NOT EXISTS acesso_dp_a_aplicar ON private.acesso_dp (vale_de) WHERE aplicado_em IS NULL;
CREATE INDEX IF NOT EXISTS acesso_dp_por_colaborador ON private.acesso_dp (dp_colaborador_id, vale_de DESC);
ALTER TABLE private.acesso_dp ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.acesso_dp FROM PUBLIC, anon, authenticated;

-- Conta bloqueada no login tambem e recusada na API: a sessao ja aberta nao espera vencer.
CREATE OR REPLACE FUNCTION private.conta_desativada(p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_uid AND u.banned_until > now())
      OR (EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid)
          AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = p_uid AND s.is_active IS NOT FALSE)
          AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p_uid AND r.role::text <> 'salesperson'))
$$;

-- Ha outro administrador de verdade: consegue entrar, confirmou o e-mail e nao e conta de teste.
CREATE OR REPLACE FUNCTION private.ha_outro_administrador(p_uid uuid, p_agora timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
     WHERE r.role::text = 'admin' AND r.user_id IS DISTINCT FROM p_uid
       AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until <= p_agora)
       AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.auth_user_id = u.id AND s.eh_teste))
$$;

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
  v_n     integer := 0;
BEGIN
  -- Dois avisos da mesma pessoa ao mesmo tempo, ou dois administradores no mesmo instante, um de cada vez.
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));
  FOR a IN SELECT * FROM private.acesso_dp WHERE aplicado_em IS NULL AND vale_de <= p_agora ORDER BY vale_de, ocorrido_em FOR UPDATE LOOP
    v_sp := NULL; v_uid := NULL; v_nome := NULL;
    SELECT s.id, s.auth_user_id, s.name INTO v_sp, v_uid, v_nome
      FROM private.vendedor_dp v JOIN public.salespeople s ON s.id = v.salesperson_id WHERE v.dp_colaborador_id = a.dp_colaborador_id;
    -- quem nao e vendedor traz o vinculo no proprio login
    IF v_uid IS NULL THEN
      SELECT u.id INTO v_uid FROM auth.users u WHERE u.raw_app_meta_data->>'dp_colaborador_id' = a.dp_colaborador_id ORDER BY u.created_at LIMIT 1;
    END IF;

    IF EXISTS (SELECT 1 FROM private.acesso_dp n WHERE n.dp_colaborador_id = a.dp_colaborador_id AND n.evento_id <> a.evento_id
                AND n.vale_de <= p_agora AND (n.vale_de, n.ocorrido_em, n.evento_id) > (a.vale_de, a.ocorrido_em, a.evento_id)) THEN
      v_fez := 'superado';
    ELSIF v_sp IS NULL AND v_uid IS NULL THEN
      v_fez := 'sem_conta';
    ELSIF a.acao = 'revogar' AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v_uid AND r.role::text = 'admin')
          AND NOT private.ha_outro_administrador(v_uid, p_agora) THEN
      v_fez := 'unico_administrador';
    ELSIF a.acao = 'revogar' THEN
      v_fez := 'bloqueado';
      UPDATE public.salespeople SET is_active = false WHERE id = v_sp AND is_active;
      UPDATE auth.users SET banned_until = p_agora + interval '100 years', updated_at = p_agora WHERE id = v_uid;
      DELETE FROM auth.sessions WHERE user_id = v_uid;
    ELSE
      v_fez := 'liberado';
      UPDATE public.salespeople SET is_active = true WHERE id = v_sp AND NOT is_active;
      UPDATE auth.users SET banned_until = NULL, updated_at = p_agora WHERE id = v_uid AND banned_until IS NOT NULL;
    END IF;

    -- O do unico administrador continua a aplicar, e so avisa na primeira vez.
    UPDATE private.acesso_dp SET aplicado_em = CASE WHEN v_fez <> 'unico_administrador' THEN p_agora END, salesperson_id = v_sp, auth_user_id = v_uid, resultado = v_fez
     WHERE evento_id = a.evento_id;
    CONTINUE WHEN v_fez = 'unico_administrador' AND a.resultado = v_fez;
    IF v_fez IN ('bloqueado', 'liberado', 'unico_administrador') OR (v_fez = 'sem_conta' AND a.acao = 'provisionar') THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      SELECT r.user_id, 'acesso_dp', 'security', CASE WHEN v_fez = 'unico_administrador' THEN 'critical' ELSE 'medium' END,
             CASE v_fez WHEN 'bloqueado' THEN 'Acesso retirado pelo Departamento Pessoal' WHEN 'liberado' THEN 'Acesso devolvido pelo Departamento Pessoal'
                        WHEN 'sem_conta' THEN 'Departamento Pessoal pediu acesso para quem ainda nao tem conta'
                        ELSE 'O Departamento Pessoal pediu para retirar o acesso do unico administrador' END,
             CASE v_fez WHEN 'sem_conta' THEN 'Crie a conta no login do ecossistema. Colaborador ' || a.dp_colaborador_id
                        WHEN 'unico_administrador' THEN 'Nada foi feito: sem ele, ninguem administra o sistema. Quando houver outro administrador, o acesso sai sozinho.'
                        ELSE COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id) END,
             '/configuracoes', jsonb_build_object('evento_id', a.evento_id, 'dp_colaborador_id', a.dp_colaborador_id, 'resultado', v_fez)
        FROM public.user_roles r WHERE r.role::text = 'admin';
    END IF;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;
COMMENT ON FUNCTION private.acesso_aplicar(timestamptz) IS 'Aplica os avisos de acesso do Departamento Pessoal cuja data chegou.';

CREATE OR REPLACE FUNCTION private.acesso_tratar_evento(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e    public.evento_inbox%ROWTYPE;
  v_dp text;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  IF lower(btrim(COALESCE(e.dados->>'sistema', ''))) !~ '^(promo[_ -]?)?champions([_ -]?v[0-9._]+)?$' THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'outro_sistema');
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  IF v_dp IS NULL OR e.dados #>> '{vigencia,inicio}' IS NULL THEN
    RAISE EXCEPTION 'acesso_incompleto: faltam ids.dp_colaborador_id ou dados.vigencia.inicio';
  END IF;
  INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em)
  VALUES (e.evento_id, v_dp, split_part(e.tipo, '.', 2), (e.dados #>> '{vigencia,inicio}')::timestamptz, left(e.dados->>'motivo', 500), COALESCE(e.ocorrido_em, now()))
  ON CONFLICT (evento_id) DO NOTHING;
  PERFORM private.acesso_aplicar();
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
    'resultado', COALESCE((SELECT x.resultado FROM private.acesso_dp x WHERE x.evento_id = e.evento_id), 'espera_a_data'));
END;
$$;

-- Igual a que esta no ar, com os dois avisos de acesso.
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

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

REVOKE ALL ON FUNCTION private.conta_desativada(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.ha_outro_administrador(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.acesso_aplicar(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.acesso_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.eventos_tratador_do_sistema(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.conta_desativada(uuid), private.ha_outro_administrador(uuid, timestamptz), private.acesso_aplicar(timestamptz), private.acesso_tratar_evento(uuid), public.eventos_tratador_do_sistema(uuid) TO service_role;

DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'acesso-dp-aplicar-15min') THEN
    PERFORM cron.schedule('acesso-dp-aplicar-15min', '7-59/15 * * * *', 'SELECT private.acesso_aplicar();');
  END IF;
END
$cron$;

COMMIT;
