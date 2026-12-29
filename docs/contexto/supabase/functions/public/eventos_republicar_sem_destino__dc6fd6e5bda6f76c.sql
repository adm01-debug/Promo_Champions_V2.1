CREATE OR REPLACE FUNCTION public.eventos_republicar_sem_destino(p_tipo text DEFAULT NULL::text, p_limite integer DEFAULT 500)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r record;
  v_id text;
  v_dados jsonb;
  v_ids jsonb;
  v_n int := 0;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;

  for r in
    select f.id, f.tipo, f.origem, f.dados, f.ids, f.chave_negocio, f.versao,
           o.dados as dados_da_outbox, o.ids as ids_da_outbox
      from public.evento_publicacao_falha f
      left join public.outbox o
             on o.chave_unica = f.chave_negocio and o.tipo = f.tipo
     where f.motivo = 'sem_destino'
       and f.republicado_em is null
       and (p_tipo is null or f.tipo = p_tipo)
       and coalesce(nullif(f.dados, '{}'::jsonb), nullif(o.dados, '{}'::jsonb)) is not null
     order by f.id
     limit p_limite
       for update of f skip locked
  loop
    v_dados := coalesce(nullif(r.dados, '{}'::jsonb), nullif(r.dados_da_outbox, '{}'::jsonb));
    v_ids   := coalesce(nullif(r.ids,   '{}'::jsonb), nullif(r.ids_da_outbox,   '{}'::jsonb), '{}'::jsonb);

    v_id := public.eventos_publicar(r.tipo, r.origem, v_dados, v_ids, r.chave_negocio, coalesce(r.versao, 1));

    -- `eventos_publicar` devolve o id do evento mesmo quando nao ha destino (o
    -- evento nasce na outbox e fica esperando). Marcar aqui como republicado
    -- tirava a linha da fila de drenagem antes de existir alguem para entregar:
    -- as 3.048 de producao se perderiam de vez. So conta o que ganhou entrega.
    if v_id is not null and v_id <> 'sem_destino_ativo' then
      -- A entrega que `eventos_publicar` nao cria quando o evento ja estava na
      -- outbox. So para destino ativo que assina o tipo: e o mesmo filtro de
      -- `eventos_reservar_lote`, entao destino desligado nao cria entrega e a
      -- linha fica pronta para a proxima rodada, quando ele voltar.
      insert into public.outbox_entregas (evento_id, destino)
      select v_id::uuid, d.nome
        from public.evento_destinos d
       where d.ativo and (r.tipo = any (d.tipos) or '*' = any (d.tipos))
      on conflict do nothing;
    end if;

    -- So conta como recuperado o que efetivamente ganhou entrega.
    if v_id is not null and v_id <> 'sem_destino_ativo'
       and exists (select 1 from public.outbox_entregas e where e.evento_id = v_id::uuid) then
      update public.evento_publicacao_falha
         set republicado_em = now(), evento_id = v_id::uuid, dados = v_dados, ids = v_ids
       where id = r.id;
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end;
$function$
