CREATE OR REPLACE FUNCTION public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb DEFAULT '{}'::jsonb, p_ids jsonb DEFAULT '{}'::jsonb, p_chave_unica text DEFAULT NULL::text, p_versao integer DEFAULT 1)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id text;
  v_chave text := nullif(btrim(coalesce(p_chave_unica, '')), '');
  v_tem_destino boolean;
begin
  -- Sem chave de negócio não há idempotência: publicar assim é o caminho do
  -- pagamento em dobro. Recusar é mais barato que descobrir depois.
  if v_chave is null then
    raise exception 'chave_negocio_obrigatoria: %', p_tipo using errcode = '22023';
  end if;
  if p_versao is null or p_versao < 1 then
    raise exception 'versao_invalida: % v%', p_tipo, p_versao using errcode = '22023';
  end if;

  select exists (
    select 1 from public.evento_destinos d
     where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos))
  ) into v_tem_destino;

  -- O evento nasce SEMPRE, com ou sem destino ativo. A falha é registrada para
  -- aparecer em evento_fila_saude, mas não impede a gravação: sem a linha na
  -- outbox não existe nada para reenfileirar quando o destino entrar no ar.
  insert into public.outbox (tipo, versao, origem, dados, ids, chave_unica)
  values (p_tipo, p_versao, p_origem, coalesce(p_dados, '{}'::jsonb),
          coalesce(p_ids, '{}'::jsonb), v_chave)
  on conflict (tipo, chave_unica) where chave_unica is not null do nothing
  returning evento_id::text into v_id;

  if v_id is null then
    -- Chave já publicada. Antes isto voltava na hora: evento guardado esperando
    -- destino nunca ganhava entrega e ficava na outbox para sempre. Agora a
    -- ausência de entrega é completada -- só para destino ativo que assina o
    -- tipo, e só quando ainda não existe entrega (on conflict do nothing),
    -- então republicar não duplica nada nem ressuscita entrega entregue.
    select o.evento_id::text into v_id from public.outbox o
      where o.tipo = p_tipo and o.chave_unica = v_chave;
    if v_id is null then
      return null;
    end if;
  end if;

  if v_tem_destino then
    insert into public.outbox_entregas (evento_id, destino)
    select v_id::uuid, d.nome
      from public.evento_destinos d
     where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos))
    on conflict do nothing;
  end if;

  if not v_tem_destino then
    -- Uma linha por chave pendente. Sem o filtro, cada republicacao de uma chave
    -- ja registrada criava outra linha identica: a drenagem reprocessava a mesma
    -- chave duas vezes e a contagem da saude inflava.
    insert into public.evento_publicacao_falha
      (evento_id, tipo, chave_negocio, origem, motivo, versao, dados, ids)
    select v_id::uuid, p_tipo, v_chave, p_origem, 'sem_destino', p_versao,
           coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb)
     where not exists (
       select 1 from public.evento_publicacao_falha f
        where f.tipo = p_tipo and f.chave_negocio = v_chave
          and f.motivo = 'sem_destino' and f.republicado_em is null
     );
    raise warning 'sem_destino_ativo: % (evento % guardado na outbox)', p_tipo, v_id;
    return v_id;
  end if;

  return v_id;
end;
$function$
