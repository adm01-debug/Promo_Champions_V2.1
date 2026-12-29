-- types-drift: pre-migration
-- RESGATE: evento publicado sem destino ativo deixa de ser descartado.
--
-- ORIGEM: esta correção nasceu no worktree
-- `_worktrees/Promo_Champions_V2.1/{w1751,vg1751,g1751}` (commits 9febb2237,
-- 31fa511be, 2828e2317), foi renumerada quatro vezes (20270270 -> 20270281 ->
-- 20270298) e NUNCA chegou a `main`: a blob 1f409348d245218b02dd0273a413c85df92a9dd8
-- não existe em nenhuma ref de `origin/main`. O arquivo `20270262000000`, que
-- está APLICADO em produção (ledger), também não está no repositório -- foi
-- renumerado em trabalho local que não entrou. Resultado medido em produção em
-- 2026-12-27: a função viva é a versão ANTIGA, com
-- `return 'sem_destino_ativo'` ANTES do `insert into public.outbox`, e
-- public.evento_publicacao_falha tem 3.048 linhas motivo='sem_destino' de
-- champions.pedido.status, de 22/12 a 25/12, todas com republicado_em null:
-- 3.048 eventos de mudança de status de pedido que nunca vão chegar ao Zapp.
--
-- ADAPTADO ao schema real de produção, que difere do worktree:
--   * eventos_publicar RETURNS text (o worktree assumia uuid);
--   * evento_publicacao_falha tem versao/dados/ids/evento_id/republicado_em e
--     já guarda o payload, que é o que torna o reenvio possível depois.
--
-- Duas pontas, as duas necessárias:
--   1) eventos_publicar sempre grava na outbox; sem destino ativo não cria
--      entrega e registra o motivo -- mas o evento fica guardado.
--   2) cron `eventos-republicar-sem-destino` (novo) drena o acumulado assim que
--      um destino voltar a ficar ativo. Antes, public.eventos_republicar_sem_destino
--      existia (criada em 20270299/20270342) e NINGUÉM a chamava: nem cron, nem
--      edge function, nem front. Os 3.048 eventos ficariam presos para sempre.
--
-- Reaplicável: `create or replace` e cron agendado por nome (cron.unschedule
-- antes), então rodar de novo não duplica nada.

create or replace function public.eventos_publicar(
  p_tipo text,
  p_origem text,
  p_dados jsonb default '{}'::jsonb,
  p_ids jsonb default '{}'::jsonb,
  p_chave_unica text default null,
  p_versao int default 1
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function public.eventos_publicar(text, text, jsonb, jsonb, text, int)
  from public, anon, authenticated;
grant execute on function public.eventos_publicar(text, text, jsonb, jsonb, text, int)
  to service_role;

comment on function public.eventos_publicar(text, text, jsonb, jsonb, text, int) is
  'Publica um fato na outbox. Grava sempre, mesmo sem destino ativo (o evento espera o destino em vez de sumir); o motivo fica em evento_publicacao_falha com dados/ids para eventos_republicar_sem_destino reenviar depois.';

-- ── Drenagem automática do acumulado ────────────────────────────────────────
-- public.eventos_republicar_sem_destino existia desde a 20270299 e nao tinha
-- chamador. Medido em producao: 3.048 linhas motivo='sem_destino', todas com
-- evento_publicacao_falha.dados NULO e com d.ativo=false nos dois destinos, e a
-- versao anterior exigia `f.dados is not null` e `exists (... d.ativo)`. Nunca
-- drenava nada -- nem com destino ativo, porque o payload nunca foi gravado na
-- linha da falha.
--
-- O payload real de 1.453 dessas linhas esta na public.outbox, casado por
-- chave_unica = chave_negocio (as outras 1.595 nunca foram gravadas em lugar
-- nenhum: o evento morreu antes). Por isso a busca do payload aqui e em duas
-- fontes, e a entrega e criada na hora -- as 1.453 estao na outbox sem nenhuma
-- linha em outbox_entregas, e `eventos_reservar_lote` so olha essa tabela.
-- Sem isso, republicar so trocaria `sem_destino` por um evento parado na
-- outbox para sempre.
create or replace function public.eventos_republicar_sem_destino(p_tipo text default null, p_limite integer default 500)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $$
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
$$;

revoke all on function public.eventos_republicar_sem_destino(text, int) from public, anon, authenticated;
grant execute on function public.eventos_republicar_sem_destino(text, int) to service_role;

-- Roda a cada 10 min. Com nenhum destino ativo ela sai sem trabalho (o insert
-- de entrega nao acha destino e `eventos_publicar` devolve 'sem_destino_ativo'),
-- e as linhas continuam guardadas para quando um destino voltar.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'eventos-republicar-sem-destino') then
    perform cron.unschedule('eventos-republicar-sem-destino');
  end if;
  perform cron.schedule(
    'eventos-republicar-sem-destino',
    '*/10 * * * *',
    $cron$select public.eventos_republicar_sem_destino(null, 500)$cron$
  );
end $$;
