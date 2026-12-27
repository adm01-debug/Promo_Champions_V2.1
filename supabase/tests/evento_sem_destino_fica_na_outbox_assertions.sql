-- Prova do aceite: fato publicado sem destino ativo NÃO some.
--
-- Antes: eventos_publicar saía sem gravar em `outbox`, e eventos_reenfileirar
-- (o caminho de volta) não achava nada para reenfileirar quando o destino
-- entrasse no ar. Depois: a linha existe na outbox, sem entrega, e o motivo
-- aparece em evento_publicacao_falha.
--
-- Roda dentro de transação e desfaz tudo no final.

begin;

do $$
declare
  v_id uuid;
  v_chave text := 'teste:sem-destino:' || gen_random_uuid()::text;
  v_tipo text := 'teste.sem_destino';
  v_entregas int;
  v_falhas int;
begin
  -- Garante o cenário: nenhum destino ativo assina o tipo.
  insert into public.evento_destinos (nome, url, tipos, segredo_env, ativo)
  values ('teste_inerte', 'https://placeholder.invalid/' || v_tipo, array[v_tipo],
          'PROMO_EVENTOS_TESTE', false)
  on conflict (nome) do update set ativo = false;

  v_id := public.eventos_publicar(v_tipo, 'teste', '{"x":1}'::jsonb, '{}'::jsonb, v_chave);

  if v_id is null then
    raise exception 'evento sem destino deveria ser gravado na outbox, veio null';
  end if;

  if not exists (select 1 from public.outbox o where o.evento_id = v_id and o.chave_unica = v_chave) then
    raise exception 'evento % nao esta na outbox', v_id;
  end if;

  select count(*) into v_entregas from public.outbox_entregas e where e.evento_id = v_id;
  if v_entregas <> 0 then
    raise exception 'sem destino ativo nao deveria criar entrega, criou %', v_entregas;
  end if;

  select count(*) into v_falhas from public.evento_publicacao_falha f
   where f.tipo = v_tipo and f.chave_negocio = v_chave and f.motivo = 'sem_destino';
  if v_falhas <> 1 then
    raise exception 'motivo sem_destino deveria ser registrado uma vez, registrou %', v_falhas;
  end if;

  -- Idempotência preservada: repetir a publicação não cria evento novo.
  if public.eventos_publicar(v_tipo, 'teste', '{"x":2}'::jsonb, '{}'::jsonb, v_chave) <> v_id then
    raise exception 'republicacao da mesma chave deveria devolver o mesmo evento';
  end if;

  delete from public.evento_publicacao_falha where tipo = v_tipo;
  delete from public.outbox where evento_id = v_id;
end $$;

rollback;
