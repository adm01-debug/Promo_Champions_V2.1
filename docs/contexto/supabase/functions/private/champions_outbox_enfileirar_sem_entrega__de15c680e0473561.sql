CREATE OR REPLACE FUNCTION private.champions_outbox_enfileirar_sem_entrega(p_tipo text DEFAULT NULL::text, p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limite integer DEFAULT 500)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r   record;
  v_n int := 0;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;
  -- Sem data, sairia tudo o que ficou guardado desde sempre.
  if p_desde is null then
    raise exception '[DESDE_OBRIGATORIO] Diga a partir de quando.' using errcode = '22023';
  end if;
  for r in
    select o.evento_id, o.tipo, o.chave_unica
      from public.outbox o
     where o.tipo <> 'kit.rota.teste'
       and (p_tipo is null or o.tipo = p_tipo)
       and o.ocorrido_em >= p_desde
       and not private.aviso_fica_guardado(o.ids)
       and not exists (select 1 from public.outbox_entregas e where e.evento_id = o.evento_id)
       and exists (select 1 from public.evento_destinos d
                    where d.ativo and (o.tipo = any (d.tipos) or '*' = any (d.tipos))
                      and not private.aviso_e_de_antes(d.nome, o.ocorrido_em))
     order by o.ocorrido_em, o.evento_id
     limit p_limite
       for update of o skip locked
  loop
    insert into public.outbox_entregas (evento_id, destino)
    select r.evento_id, d.nome
      from public.evento_destinos d
     where d.ativo and (r.tipo = any (d.tipos) or '*' = any (d.tipos))
    on conflict (evento_id, destino) do nothing;
    update public.evento_publicacao_falha f
       set republicado_em = now(), evento_id = r.evento_id
     where f.motivo = 'sem_destino'
       and f.republicado_em is null
       and f.tipo = r.tipo
       and f.chave_negocio = r.chave_unica;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$function$
