-- Evento publicado sem destino ativo não pode ser descartado.
--
-- A `eventos_publicar` de 20270101000000, quando nenhum destino assina o tipo,
-- gravava o motivo em `evento_publicacao_falha` e saía SEM criar a linha em
-- `outbox`. O comentário da migration do destino Zapp prometia o contrário ("o
-- evento continua na outbox (nada é perdido)"), e o caminho de volta
-- `eventos_reenfileirar` só alcança entrega que existe: sem evento na outbox não
-- há o que reenfileirar quando o destino entra no ar.
--
-- Medido em produção em 2026-12-23: 1.595 fatos `champions.pedido.status`
-- publicados e perdidos (Zapp sem URL, destino inativo) e 953
-- `pedido.formalizado` barrados antes por falta de empresa no Singu.
--
-- Regra nova: o evento sempre nasce na outbox; sem destino ativo, a linha fica
-- sem entrega (nada a reservar) e o motivo continua em `evento_publicacao_falha`
-- e na coluna `sem_destino` de `evento_fila_saude`. Quando o destino entrar no
-- ar, `eventos_reenviar_janela` ou `eventos_reenfileirar` entregam o acumulado.
--
-- Reaplicável: `create or replace` da mesma assinatura.

create or replace function public.eventos_publicar(
  p_tipo text,
  p_origem text,
  p_dados jsonb default '{}'::jsonb,
  p_ids jsonb default '{}'::jsonb,
  p_chave_unica text default null,
  p_versao int default 1
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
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
  -- aparecer em `evento_fila_saude`, mas não impede a gravação.
  insert into public.outbox (tipo, versao, origem, dados, ids, chave_unica)
  values (p_tipo, p_versao, p_origem, coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb), v_chave)
  on conflict (tipo, chave_unica) where chave_unica is not null do nothing
  returning evento_id into v_id;

  if v_id is null then
    select o.evento_id into v_id from public.outbox o
      where o.tipo = p_tipo and o.chave_unica = v_chave;
    return v_id;                                       -- já publicado: nada novo a entregar
  end if;

  if not v_tem_destino then
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo)
    values (p_tipo, v_chave, p_origem, 'sem_destino');
    raise warning 'sem_destino_ativo: % (evento % guardado na outbox)', p_tipo, v_id;
    return v_id;
  end if;

  insert into public.outbox_entregas (evento_id, destino)
  select v_id, d.nome
    from public.evento_destinos d
   where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos));
  return v_id;
end;
$$;

revoke all on function public.eventos_publicar(text, text, jsonb, jsonb, text, int) from public, anon, authenticated;
grant execute on function public.eventos_publicar(text, text, jsonb, jsonb, text, int) to service_role;

-- Isencao da regra (1) do check-schema-sql-fresh.mjs: esta migration nao tem o
-- que acrescentar ao schema.sql. A funcao `public.eventos_publicar` descrita
-- acima ja esta em supabase/schema.sql desde o dump da #1757 (#1755 aplicou em
-- producao), com corpo identico ao da 20270101000000 mais o desvio da outbox.
-- Conferido byte a byte: `pg_get_functiondef` de producao == corpo no schema.sql.
--
-- SEM DDL: INTENCIONAL
