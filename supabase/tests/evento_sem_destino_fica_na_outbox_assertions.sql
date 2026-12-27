-- Prova do aceite: fato publicado sem destino ativo NAO some, e e recuperado
-- quando o destino volta ao ar.
--
-- Antes (producao, 2026-12-27): eventos_publicar saia com
-- 'sem_destino_ativo' ANTES do insert em `outbox`. Medido: 3.048 linhas em
-- evento_publicacao_falha motivo='sem_destino' (champions.pedido.status,
-- 22/12 a 25/12) sem nenhuma linha correspondente na outbox -- eventos que nao
-- tem como ser reenviados.
--
-- Depois: a linha existe na outbox sem entrega, o motivo fica em
-- evento_publicacao_falha com dados/ids, e public.eventos_republicar_sem_destino
-- (chamada pelo cron 'eventos-republicar-sem-destino') entrega o acumulado
-- assim que um destino ativo assinar o tipo.
--
-- Roda dentro de transacao e desfaz tudo no final.

begin;

do $$
declare
  v_id text;
  v_chave text := 'teste:sem-destino:' || gen_random_uuid()::text;
  v_tipo text := 'teste.sem_destino';
  v_entregas int;
  v_falhas int;
  v_recuperados int;
begin
  -- Cenario: nenhum destino ativo assina o tipo.
  insert into public.evento_destinos (nome, url, tipos, segredo_env, ativo)
  values ('teste_inerte', 'https://placeholder.invalid/' || v_tipo, array[v_tipo],
          'PROMO_EVENTOS_TESTE', false)
  on conflict (nome) do update set ativo = false;

  v_id := public.eventos_publicar(v_tipo, 'teste', '{"x":1}'::jsonb, '{}'::jsonb, v_chave);

  if v_id is null then
    raise exception 'evento sem destino deveria ser gravado na outbox, veio null';
  end if;

  if not exists (select 1 from public.outbox o where o.evento_id = v_id::uuid and o.chave_unica = v_chave) then
    raise exception 'evento % nao esta na outbox', v_id;
  end if;

  select count(*) into v_entregas from public.outbox_entregas e where e.evento_id = v_id::uuid;
  if v_entregas <> 0 then
    raise exception 'sem destino ativo nao deveria criar entrega, criou %', v_entregas;
  end if;

  select count(*) into v_falhas from public.evento_publicacao_falha f
   where f.tipo = v_tipo and f.chave_negocio = v_chave and f.motivo = 'sem_destino'
     and f.dados is not null;
  if v_falhas <> 1 then
    raise exception 'motivo sem_destino com payload deveria ser registrado uma vez, registrou %', v_falhas;
  end if;

  -- Idempotencia preservada: repetir a publicacao devolve o mesmo evento.
  if public.eventos_publicar(v_tipo, 'teste', '{"x":2}'::jsonb, '{}'::jsonb, v_chave) <> v_id then
    raise exception 'republicacao da mesma chave deveria devolver o mesmo evento';
  end if;

  -- Destino volta ao ar e a drenagem entrega o acumulado.
  update public.evento_destinos set ativo = true where nome = 'teste_inerte';
  v_recuperados := public.eventos_republicar_sem_destino(v_tipo, 100);

  if v_recuperados < 1 then
    raise exception 'drenagem deveria recuperar o evento pendente, recuperou %', v_recuperados;
  end if;

  select count(*) into v_entregas from public.outbox_entregas e where e.evento_id = v_id::uuid;
  if v_entregas <> 1 then
    raise exception 'evento recuperado deveria ter exatamente 1 entrega, tem %', v_entregas;
  end if;

  -- Drenar de novo nao duplica entrega.
  perform public.eventos_republicar_sem_destino(v_tipo, 100);
  select count(*) into v_entregas from public.outbox_entregas e where e.evento_id = v_id::uuid;
  if v_entregas <> 1 then
    raise exception 'drenagem repetida duplicou entrega (%).', v_entregas;
  end if;

  delete from public.outbox_entregas where evento_id = v_id::uuid;
  delete from public.evento_publicacao_falha where tipo = v_tipo;
  delete from public.outbox where evento_id = v_id::uuid;
end $$;

rollback;
