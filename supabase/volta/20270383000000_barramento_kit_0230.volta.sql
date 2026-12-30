-- RASCUNHO gerado por conferir-entrega.py a partir da estrutura real. Leia, complete o que estiver em FALTA e rode a conferencia de novo.
\set ON_ERROR_STOP on
BEGIN;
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
$function$;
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
$function$;
DROP INDEX IF EXISTS public."evento_inbox_erros_abertos_idx";
DROP INDEX IF EXISTS public."evento_inbox_motivo_idx";
DROP INDEX IF EXISTS public."evento_inbox_tipo_idx";
DROP INDEX IF EXISTS public."evento_publicacao_falha_aberta_idx";
DROP INDEX IF EXISTS public."evento_publicacao_falha_vez_idx";
DROP INDEX IF EXISTS public."outbox_entregas_destino_idx";
DROP INDEX IF EXISTS public."outbox_entregas_vez_idx";
DROP INDEX IF EXISTS public."outbox_tipo_idx";
COMMIT;
