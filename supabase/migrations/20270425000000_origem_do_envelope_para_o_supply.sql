-- E270: o destino `supply` recebe `pedido.formalizado` com origem `champions`.
--
-- Causa: a outbox grava `origem = 'promo_champions'` e o receptor de Compras do Supply exige
-- `champions` nesse tipo. Em banco de ensaio, com o despachante daqui e o receptor da `main` de
-- la, a entrega voltava `422 origem_invalida` e nenhuma tarefa de compra nascia.
--
-- Muda so o envelope montado para o destino `supply`. A outbox, o identificador do evento, os
-- `ids` e os outros destinos ficam como estavam. Nao liga destino nem enfileira nada.
--
-- Atencao: uma proxima versao do kit de eventos que reescreva esta funcao precisa manter o
-- `case` (a suite `origem_do_envelope_para_o_supply_assertions.sql` reprova se sumir).
--
-- Desfazer: `supabase/volta/20270425000000_origem_do_envelope_para_o_supply.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

create or replace function public.eventos_reservar_lote(p_limite int default 25)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  with vez as (
    select e.evento_id, e.destino
      from public.outbox_entregas e
      join public.evento_destinos d on d.nome = e.destino and d.ativo
     where (e.status in ('pendente', 'erro') and e.proxima_tentativa_em <= now())
        or (e.status = 'enviando' and e.reservado_em < now() - interval '5 minutes')
     order by e.proxima_tentativa_em
     limit greatest(coalesce(p_limite, 25), 1)
       for update of e skip locked
  ), reservadas as (
    update public.outbox_entregas e
       set status = 'enviando', tentativas = e.tentativas + 1, reservado_em = now()
      from vez
     where e.evento_id = vez.evento_id and e.destino = vez.destino
    returning e.evento_id, e.destino, e.tentativas
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'evento_id', r.evento_id,
           'destino', r.destino,
           'tentativas', r.tentativas,
           'url', d.url,
           'segredo_env', d.segredo_env,
           'nome_chave', d.nome_chave,
           'envelope', jsonb_build_object(
             'evento_id', o.evento_id, 'tipo', o.tipo, 'versao', o.versao,
             -- E270: o receptor de Compras so aceita `champions` (nome curto, como os demais
             -- emissores dele). So o envelope do `supply` muda; a outbox segue como nasceu.
             'origem', case when d.nome = 'supply' and o.origem = 'promo_champions'
                            then 'champions' else o.origem end,
             'ocorrido_em', o.ocorrido_em, 'ids', o.ids, 'dados', o.dados)
         ) order by o.ocorrido_em), '[]'::jsonb)
    into v
    from reservadas r
    join public.outbox o on o.evento_id = r.evento_id
    join public.evento_destinos d on d.nome = r.destino;
  return v;
end;
$$;

revoke all on function public.eventos_reservar_lote(int) from public, anon, authenticated;
grant execute on function public.eventos_reservar_lote(int) to service_role;

COMMIT;
