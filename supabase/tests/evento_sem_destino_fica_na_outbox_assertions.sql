-- Asserts de `eventos_publicar` + `eventos_republicar_sem_destino`.
-- Roda em transação e desfaz (rollback no fim). Exige o schema de outbox
-- (eventos_publicar, outbox, outbox_entregas, evento_publicacao_falha,
-- evento_destinos) e os dois destinos cadastrados.
begin;

do $$
declare
  v_id text;
  v_n int;
  v_destino text;
begin
  -- 1. sem destino ativo o evento NAO se perde: nasce na outbox, sem entrega,
  --    e o motivo fica registrado com o payload.
  update public.evento_destinos set ativo = false;
  v_id := public.eventos_publicar(
    'champions.pedido.status', 'promo_champions',
    '{"etapa":"pending"}'::jsonb, '{"champions_pedido_id":"t1"}'::jsonb,
    'assert:sem_destino:1', 1);
  if v_id is null then raise exception 'evento sem destino nao foi gravado'; end if;
  if not exists (select 1 from public.outbox where evento_id = v_id::uuid) then
    raise exception 'evento sem destino fora da outbox';
  end if;
  if exists (select 1 from public.outbox_entregas where evento_id = v_id::uuid) then
    raise exception 'evento sem destino ganhou entrega';
  end if;
  if not exists (select 1 from public.evento_publicacao_falha
                  where chave_negocio = 'assert:sem_destino:1' and motivo = 'sem_destino') then
    raise exception 'motivo sem_destino nao registrado';
  end if;

  -- 2. republicar a mesma chave nao duplica linha da outbox nem da falha.
  perform public.eventos_publicar('champions.pedido.status','promo_champions',
    '{"etapa":"pending"}'::jsonb,'{}'::jsonb,'assert:sem_destino:1',1);
  if (select count(*) from public.outbox where chave_unica = 'assert:sem_destino:1') <> 1 then
    raise exception 'republicacao duplicou a outbox';
  end if;
  if (select count(*) from public.evento_publicacao_falha where chave_negocio = 'assert:sem_destino:1') <> 1 then
    raise exception 'republicacao duplicou a linha de falha';
  end if;

  -- 3. com NENHUM destino ativo a drenagem nao recupera nada (e nao apaga a fila).
  v_n := public.eventos_republicar_sem_destino(null, 500);
  if v_n <> 0 then raise exception 'drenou % sem destino ativo', v_n; end if;
  if not exists (select 1 from public.evento_publicacao_falha
                  where chave_negocio = 'assert:sem_destino:1' and republicado_em is null) then
    raise exception 'linha sumiu da fila de drenagem com destino desligado';
  end if;

  -- 4. destino volta a ficar ativo: a drenagem usa o payload preservado na
  --    outbox (a linha da falha nao tem payload), cria a entrega e marca.
  select nome into v_destino from public.evento_destinos where '*' = any (tipos) limit 1;
  update public.evento_destinos set ativo = true where nome = v_destino;
  v_n := public.eventos_republicar_sem_destino(null, 500);
  if v_n <> 1 then raise exception 'drenagem recuperou % (esperado 1)', v_n; end if;
  if not exists (
    select 1 from public.outbox_entregas e
      join public.outbox o on o.evento_id = e.evento_id
     where o.chave_unica = 'assert:sem_destino:1' and e.destino = v_destino
  ) then raise exception 'evento recuperado sem entrega'; end if;
  if not exists (select 1 from public.evento_publicacao_falha
                  where chave_negocio = 'assert:sem_destino:1' and republicado_em is not null) then
    raise exception 'evento recuperado nao foi marcado';
  end if;

  -- 5. drenar de novo nao duplica.
  v_n := public.eventos_republicar_sem_destino(null, 500);
  if v_n <> 0 then raise exception 'segunda drenagem recuperou %', v_n; end if;
  if (select count(*) from public.outbox_entregas e join public.outbox o on o.evento_id=e.evento_id
       where o.chave_unica='assert:sem_destino:1') <> 1 then
    raise exception 'entrega duplicada';
  end if;
end $$;

select 'evento_sem_destino: asserts ok' as resultado;
rollback;
