-- E240 - ferias e desligamento do Departamento Pessoal no Promo Champions.
--
-- O desligamento ja chega hoje por colaborador.desligado: o acesso sai pelo par
-- confirmado (20270367/20270369). Aqui ele passa a retirar TAMBEM a carteira de
-- tarefas: as tarefas abertas (pending/in_progress, nao apagadas) dos cadastros de
-- vendedor ligados a pessoa ficam sem responsavel (salesperson_id NULL), o
-- administrador e avisado com a contagem e o historico (completed/cancelled e
-- soft-deleted) fica intacto. Nada e apagado.
--
-- As ferias chegam por ferias.* (solicitada, aprovada, iniciada, concluida,
-- cancelada, alterada). So iniciada e concluida mudam a situacao (de_ferias /
-- encerrada); os outros quatro sao aceitos e registrados como ignorados. O
-- contrato gerado do DP ainda nao lista ferias.*; os campos sao validados aqui
-- conforme o que o DP publica (dp_ferias_id, dp_colaborador_id, data_inicio,
-- data_fim, ocorrido_em).
--
-- Vinculo do desligado com a carteira: private.vendedor_dp (par confirmado pelo
-- administrador). Sem par confirmado nada muda no acesso (aviso ja existente
-- dp_desligado_sem_par) e nada e retirado da carteira.
--
-- types-drift: pre-migration
BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS private.colaborador_dp_ferias (
  dp_ferias_id text NOT NULL PRIMARY KEY,
  dp_colaborador_id text NOT NULL,
  data_inicio date,
  data_fim date,
  situacao text NOT NULL,
  ocorrido_em timestamptz NOT NULL,
  evento_id uuid NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT colaborador_dp_ferias_situacao_check CHECK (situacao IN ('de_ferias', 'encerrada', 'ignorada'))
);
CREATE INDEX IF NOT EXISTS colaborador_dp_ferias_por_pessoa ON private.colaborador_dp_ferias (dp_colaborador_id, data_inicio DESC);

CREATE TABLE IF NOT EXISTS private.colaborador_dp_ferias_ignorados (
  evento_id uuid NOT NULL PRIMARY KEY,
  dp_ferias_id text,
  dp_colaborador_id text,
  tipo text NOT NULL,
  motivo text NOT NULL,
  ocorrido_em timestamptz NOT NULL,
  recebido_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.colaborador_dp_ferias ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.colaborador_dp_ferias_ignorados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.colaborador_dp_ferias, private.colaborador_dp_ferias_ignorados FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE private.colaborador_dp_ferias IS 'Ferias que o Departamento Pessoal avisou ao Champions: so iniciada e concluida mudam a situacao. O DP e o dono do dado.';
COMMENT ON TABLE private.colaborador_dp_ferias_ignorados IS 'Avisos de ferias sem efeito no Champions (solicitada, aprovada, cancelada, alterada): aceitos e registrados, sem repeticao.';

-- Recebe um aviso de ferias do DP (chamado por private.dp_tratar_evento).
-- So iniciada e concluida mudam a situacao; os outros quatro ficam registrados
-- como ignorados (sem erro e sem repeticao infinita).
CREATE OR REPLACE FUNCTION private.dp_ferias_receber(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e        public.evento_inbox%ROWTYPE;
  v_dp     text;
  v_fer    text;
  v_quando timestamptz;
  v_inicio date;
  v_fim    date;
  v_acao   text;
  v_sit    text;
  f        private.colaborador_dp_ferias%ROWTYPE;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  v_fer := NULLIF(btrim(COALESCE(e.ids->>'dp_ferias_id', '')), '');
  IF v_dp IS NULL OR v_fer IS NULL THEN
    RAISE EXCEPTION 'ferias_sem_identificador: faltam ids.dp_ferias_id ou ids.dp_colaborador_id';
  END IF;
  v_quando := LEAST(COALESCE((e.dados->>'ocorrido_em')::timestamptz, e.ocorrido_em, clock_timestamp()), clock_timestamp());
  v_acao := lower(split_part(e.tipo, '.', 2));
  -- Campos do aviso: data_inicio/data_fim em texto ISO; tolera vazio.
  v_inicio := NULLIF(btrim(COALESCE(e.dados->>'data_inicio', '')), '')::date;
  v_fim := NULLIF(btrim(COALESCE(e.dados->>'data_fim', '')), '')::date;

  -- Dois avisos da mesma pessoa, um de cada vez (mesmo cadeado de private.acesso_aplicar).
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));

  IF v_acao NOT IN ('iniciada', 'concluida') THEN
    INSERT INTO private.colaborador_dp_ferias_ignorados (evento_id, dp_ferias_id, dp_colaborador_id, tipo, motivo, ocorrido_em)
    VALUES (e.evento_id, v_fer, v_dp, e.tipo, 'ferias_sem_efeito', v_quando)
    ON CONFLICT (evento_id) DO NOTHING;
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'ferias_sem_efeito', 'dp_ferias_id', v_fer);
  END IF;

  v_sit := CASE WHEN v_acao = 'iniciada' THEN 'de_ferias' ELSE 'encerrada' END;

  INSERT INTO private.colaborador_dp_ferias AS x (dp_ferias_id, dp_colaborador_id, data_inicio, data_fim, situacao, ocorrido_em, evento_id, atualizado_em)
  VALUES (v_fer, v_dp, v_inicio, v_fim, v_sit, v_quando, e.evento_id, clock_timestamp())
  ON CONFLICT (dp_ferias_id) DO UPDATE
    SET dp_colaborador_id = EXCLUDED.dp_colaborador_id,
        data_inicio = COALESCE(EXCLUDED.data_inicio, x.data_inicio),
        data_fim = COALESCE(EXCLUDED.data_fim, x.data_fim),
        situacao = EXCLUDED.situacao,
        ocorrido_em = EXCLUDED.ocorrido_em,
        evento_id = EXCLUDED.evento_id,
        atualizado_em = clock_timestamp()
    -- So o aviso mais novo muda a situacao; aviso antigo (fora de ordem) nao volta atras.
    WHERE EXCLUDED.ocorrido_em > x.ocorrido_em
  RETURNING x.* INTO f;
  IF f.dp_ferias_id IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'aviso_antigo', 'dp_ferias_id', v_fer);
  END IF;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'resultado', v_sit, 'dp_ferias_id', v_fer);
END;
$function$;

-- Leitura das ferias para o administrador (mesmo padrao de public.colaborador_dp_listar).
CREATE OR REPLACE FUNCTION public.colaborador_dp_ferias_listar()
 RETURNS TABLE(dp_ferias_id text, dp_colaborador_id text, data_inicio date, data_fim date, situacao text, ocorrido_em timestamptz)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador ve as ferias recebidas do Departamento Pessoal.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT f.dp_ferias_id, f.dp_colaborador_id, f.data_inicio, f.data_fim, f.situacao, f.ocorrido_em
    FROM private.colaborador_dp_ferias f
   ORDER BY f.dp_colaborador_id, f.data_inicio DESC NULLS LAST, f.dp_ferias_id;
END;
$function$;

-- private.dp_tratar_evento: encaminha ferias.* para private.dp_ferias_receber.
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

  IF e.tipo LIKE 'ferias.%' THEN
    RETURN private.dp_ferias_receber(p_evento_id);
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
-- public.eventos_tratador_do_sistema: aceita os seis tipos ferias.* (os mesmos chamam private.dp_tratar_evento).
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

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado', 'comissao.percentual.definido',
                  'ferias.solicitada', 'ferias.aprovada', 'ferias.iniciada', 'ferias.concluida', 'ferias.cancelada', 'ferias.alterada') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if e.tipo = 'cliente.respondeu' then
    return private.cliente_respondeu_tratar(p_evento_id);
  end if;

  if e.tipo in ('sinal.pago', 'sinal.confirmado') then
    return private.sinal_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;
-- private.acesso_aplicar: no bloqueio, retira a carteira de tarefas do desligado e avisa o administrador.
CREATE OR REPLACE FUNCTION private.acesso_aplicar(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  a       private.acesso_dp%ROWTYPE;
  v_sp    uuid;
  v_uid   uuid;
  v_fez   text;
  v_nome  text;
  v_vale  uuid;
  v_fora  boolean;
  v_n     integer := 0;
  v_carteira integer := 0;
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
      -- E240: o desligamento pelo DP (colaborador.desligado com pessoa confirmada) tambem bloqueia.
      -- A carteira de tarefas de quem perde o acesso sai: as tarefas abertas (pending/in_progress, nao
      -- apagadas) ficam sem responsavel; o historico (completed/cancelled e soft-deleted) fica intacto.
      UPDATE public.tasks t SET salesperson_id = NULL, updated_at = p_agora
       WHERE t.salesperson_id IN (SELECT v.salesperson_id FROM private.vendedor_dp v WHERE v.dp_colaborador_id = a.dp_colaborador_id)
         AND t.status IN ('pending', 'in_progress') AND t.deleted_at IS NULL;
      GET DIAGNOSTICS v_carteira = ROW_COUNT;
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
    IF v_fez = 'bloqueado' AND v_carteira > 0 THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      SELECT r.user_id, 'tarefas_sem_responsavel', 'security', 'high',
             'Tarefas abertas de quem foi desligado ficaram sem responsavel',
             v_carteira || CASE WHEN v_carteira = 1 THEN ' tarefa aberta de ' ELSE ' tarefas abertas de ' END || COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id)
             || ' ficou sem responsavel. Atribua a outro vendedor em Tarefas; o historico foi mantido.',
             '/tarefas', jsonb_build_object('evento_id', a.evento_id, 'dp_colaborador_id', a.dp_colaborador_id, 'salesperson_id', v_sp, 'quantidade', v_carteira)
        FROM public.user_roles r WHERE r.role::text = 'admin';
    END IF;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$function$;
REVOKE ALL ON FUNCTION private.dp_ferias_receber(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.colaborador_dp_ferias_listar() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.dp_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION private.dp_tratar_evento(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.acesso_aplicar(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.eventos_tratador_do_sistema(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.dp_ferias_receber(uuid), private.acesso_aplicar(timestamptz), private.dp_tratar_evento(uuid), public.eventos_tratador_do_sistema(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.colaborador_dp_ferias_listar() TO authenticated, service_role;

COMMENT ON FUNCTION private.dp_ferias_receber(uuid) IS 'Recebe aviso de ferias do Departamento Pessoal. So iniciada e concluida mudam a situacao (de_ferias/encerrada); os demais tipos ficam registrados como ignorados.';
COMMENT ON FUNCTION public.colaborador_dp_ferias_listar() IS 'Administrador ve as ferias que o Departamento Pessoal avisou ao Champions.';

COMMIT;
