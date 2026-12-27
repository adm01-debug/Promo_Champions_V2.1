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
    insert into public.evento_publicacao_falha
      (evento_id, tipo, chave_negocio, origem, motivo, versao, dados, ids)
    values (v_id::uuid, p_tipo, v_chave, p_origem, 'sem_destino', p_versao,
            coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb));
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
-- public.eventos_republicar_sem_destino(text, int) já existia e não tinha
-- chamador. Roda a cada 10 min; quando nenhum destino está ativo a própria
-- função sai sem trabalho (o `exists` do laço não acha destino), então o custo
-- em repouso é um índice pelo motivo.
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
