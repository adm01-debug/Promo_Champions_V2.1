CREATE OR REPLACE FUNCTION public.evento_inbox_ligacao_hello()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_ref text := new.ids->>'origem_registro_id';
  v_sessao text := new.ids->>'hello_call_session_id';
  v_cliente uuid;
  v_status text := new.dados->>'status';
  v_seg int := greatest(coalesce((new.dados->>'duracao_segundos')::int, 0), 0);
  v_agente text := nullif(btrim(coalesce(new.dados->>'agente', '')), '');
  v_quando timestamptz;
  v_texto text;
begin
  if new.tipo <> 'ligacao.registrada'
     or coalesce(new.dados->>'origem_sistema', '') <> 'champions'
     or v_sessao is null
     or v_ref is null
     or v_ref !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return new;
  end if;

  begin
    select c.id into v_cliente from public.clients c where c.id = v_ref::uuid;
    if v_cliente is null then
      return new;
    end if;

    v_quando := coalesce((new.dados->>'encerrada_em')::timestamptz, new.ocorrido_em, now());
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
        'evento_id', new.evento_id::text,
        'hello_call_session_id', v_sessao,
        'telefone', new.dados->>'telefone',
        'status', v_status,
        'direcao', new.dados->>'direcao',
        'duracao_segundos', v_seg,
        'agente', v_agente,
        'outcome', case when v_status = 'completed' then 'neutral' else 'no_answer' end
      )),
      v_quando
    )
    on conflict ((metadata->>'hello_call_session_id')) where metadata ? 'hello_call_session_id'
    do nothing;

    new.processado_em := now();
  exception when others then
    -- O recebimento vale mais que o efeito: sem processado_em, fica para reprocessar.
    raise warning 'evento_inbox_ligacao_hello: % (%)', sqlerrm, new.evento_id;
  end;
  return new;
end;
$function$
