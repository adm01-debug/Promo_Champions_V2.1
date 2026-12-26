-- Prova do aceite: fato publicado sem destino ativo NAO some.
--
-- Origem: a PR #1751 protegia este invariante mexendo em `public.eventos_publicar`.
-- Com o kit de eventos 0.20.7 (20270299000000) essa funcao passou a devolver
-- `'sem_destino_ativo'` e o Champions passou a guardar o fato em
-- `private.champions_fato_publicar`, que grava a linha na outbox nesse caso.
-- O invariante e o mesmo; a funcao sob teste e a do kit. O teste antigo
-- (evento_sem_destino_fica_na_outbox_assertions.sql) testava o corpo que deixou
-- de existir — este o substitui sem perder nenhuma verificacao.
--
-- Roda dentro de transacao e desfaz tudo no final.

begin;

do $$
declare
  v_id uuid;
  v_chave text := 'teste:sem-destino:' || gen_random_uuid()::text;
  v_tipo text := 'teste.sem_destino';
  v_entregas int;
  v_falhas int;
  v_repetido uuid;
begin
  -- Garante o cenario: nenhum destino ativo assina o tipo.
  insert into public.evento_destinos (nome, url, tipos, segredo_env, ativo)
  values ('teste_inerte', 'https://placeholder.invalid/' || v_tipo, array[v_tipo],
          'PROMO_EVENTOS_TESTE', false)
  on conflict (nome) do update set ativo = false;

  v_id := private.champions_fato_publicar(v_tipo, 'teste', '{"x":1}'::jsonb, '{}'::jsonb, v_chave);

  if v_id is null then
    raise exception 'fato sem destino deveria ser gravado na outbox, veio null';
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

  -- Idempotencia preservada: repetir a publicacao nao cria evento novo.
  v_repetido := private.champions_fato_publicar(v_tipo, 'teste', '{"x":2}'::jsonb, '{}'::jsonb, v_chave);
  if v_repetido is distinct from v_id then
    raise exception 'republicacao da mesma chave deveria devolver o mesmo evento (% vs %)', v_repetido, v_id;
  end if;

  delete from public.evento_publicacao_falha where tipo = v_tipo;
  delete from public.outbox where evento_id = v_id;

  raise notice 'OK: champions_fato_sem_destino_fica_na_outbox';
end $$;

rollback;
