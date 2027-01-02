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

  if e.tipo in ('responsavel.alterado', 'contato.alterado') then
    return private.singu_tratar_evento(p_evento_id);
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
$function$
