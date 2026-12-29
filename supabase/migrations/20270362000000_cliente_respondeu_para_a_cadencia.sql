-- types-drift: pre-migration
-- O cliente respondeu no Zapp: a cadencia dele para na hora, e o vendedor e avisado.
--
-- Causa: o aviso cliente.respondeu existe no contrato do kit, e ninguem o tratava aqui. A cadencia so parava
-- quando o vendedor clicava ou quando a resposta era registrada no negocio.
--
-- 1. Acha os orcamentos enviados daquele cliente: pelo orcamento citado, pelo contato e, sem nenhum dos dois, pela
--    empresa. Os outros orcamentos do mesmo contato param junto: a conversa e uma so.
-- 2. Para as cadencias ativas deles, do orcamento e da venda, como a regra que ja vale para resposta registrada
--    aqui (cadences.stop_on_reply). As tarefas pendentes sao puladas. Nada e apagado.
-- 3. Resposta de antes do inicio da cadencia nao para a cadencia nova.
-- 4. O vendedor recebe um aviso por resposta que parou alguma coisa. O texto do cliente nao vem no aviso: fica no Zapp.
-- So o Zapp publica este aviso.
--
-- Rollback: recriar public.eventos_tratador_do_sistema de 20270360000000; DROP FUNCTION
-- private.cliente_respondeu_tratar(uuid).

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION private.cliente_respondeu_tratar(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e           public.evento_inbox%ROWTYPE;
  v_quando    timestamptz;
  v_canal     text;
  v_orcamento text;
  v_contato   text;
  v_empresa   text;
  v_quotes    uuid[];
  v_paradas   uuid[];
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF COALESCE(e.origem, '') !~ '^zapp(_web)?(_v[0-9]+)?$' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_quando    := COALESCE((e.dados->>'recebido_em')::timestamptz, e.ocorrido_em, now());
  v_canal     := COALESCE(NULLIF(left(regexp_replace(lower(COALESCE(e.dados->>'canal', '')), '[^a-z_]', '', 'g'), 20), ''), 'whatsapp');
  v_orcamento := NULLIF(btrim(e.ids->>'gifts_orcamento_id'), '');
  v_contato   := NULLIF(btrim(e.ids->>'singu_contato_id'), '');
  v_empresa   := NULLIF(btrim(e.ids->>'singu_empresa_id'), '');

  SELECT q.singu_contato_id INTO v_contato FROM public.quotes q
   WHERE v_contato IS NULL AND q.external_quote_id = v_orcamento AND q.singu_contato_id IS NOT NULL LIMIT 1;
  v_contato := COALESCE(v_contato, NULLIF(btrim(e.ids->>'singu_contato_id'), ''));

  SELECT array_agg(q.id) INTO v_quotes FROM public.quotes q
   WHERE q.status = 'sent' AND q.deleted_at IS NULL AND (q.external_quote_id = v_orcamento OR q.singu_contato_id = v_contato);
  IF v_quotes IS NULL AND v_contato IS NULL THEN
    SELECT array_agg(q.id) INTO v_quotes FROM public.quotes q WHERE q.status = 'sent' AND q.deleted_at IS NULL AND q.singu_empresa_id = v_empresa;
  END IF;
  IF v_quotes IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'sem_orcamento_enviado');
  END IF;

  WITH p AS (
    UPDATE public.prospect_cadences pc
       SET status = 'paused', paused_reason = 'response_detected:' || v_canal, paused_at = now(), updated_at = now()
     WHERE pc.status = 'active' AND pc.started_at <= v_quando
       AND (pc.quote_id = ANY (v_quotes) OR pc.sale_id IN (SELECT q.sale_id FROM public.quotes q WHERE q.id = ANY (v_quotes)))
       AND EXISTS (SELECT 1 FROM public.cadences c WHERE c.id = pc.cadence_id AND c.stop_on_reply)
    RETURNING pc.id)
  SELECT array_agg(p.id) INTO v_paradas FROM p;
  IF v_paradas IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cadencias_paradas', 0);
  END IF;
  UPDATE public.cadence_tasks SET status = 'skipped', notes = concat_ws(' ', notes, '[o cliente respondeu no Zapp]'), updated_at = now()
   WHERE status = 'pending' AND prospect_cadence_id = ANY (v_paradas);

  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT s.auth_user_id, 'cliente_respondeu', 'sales', 'high', 'O cliente respondeu: responda no Zapp',
         left(string_agg(DISTINCT q.client_name || ', orcamento ' || COALESCE(q.quote_number, q.title), '; '), 400) || '. O acompanhamento automatico parou.',
         '/orcamentos', jsonb_build_object('evento_id', e.evento_id, 'zapp_conversa_id', e.ids->>'zapp_conversa_id')
    FROM public.quotes q JOIN public.salespeople s ON s.id = q.created_by
   WHERE q.id = ANY (v_quotes) AND s.is_active AND s.auth_user_id IS NOT NULL AND NOT q.eh_teste
     AND EXISTS (SELECT 1 FROM public.prospect_cadences pc WHERE pc.id = ANY (v_paradas) AND (pc.quote_id = q.id OR pc.sale_id = q.sale_id))
   GROUP BY s.auth_user_id;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cadencias_paradas', cardinality(v_paradas));
END;
$$;
COMMENT ON FUNCTION private.cliente_respondeu_tratar(uuid) IS 'cliente.respondeu do Zapp: para as cadencias ativas daquele cliente e avisa o vendedor.';

-- Igual a de 20270360000000, com cliente.respondeu.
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

REVOKE ALL ON FUNCTION private.cliente_respondeu_tratar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.eventos_tratador_do_sistema(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.cliente_respondeu_tratar(uuid), public.eventos_tratador_do_sistema(uuid) TO service_role;

COMMIT;
