-- 20270389000000_sinal_e_modo_fiscal_travam_o_pedido.sql
--
-- Causa (etapa E378): o Financeiro ja manda `sinal_percentual`, `sinal_valor` e
-- `modo_fiscal` no webhook `credito.decidido`, e o card "Definido pelo
-- Financeiro" ja mostra os tres. Mas nada impedia um pedido de seguir para
-- producao sem o sinal pago e sem o modo fiscal decidido: em producao hoje sao
-- 988 pedidos, 26 em `preparing`, e nenhum com sinal ou modo fiscal gravado.
--
-- O que esta migration faz:
--   1. `orders.sinal_pago_em` - o Financeiro confirma que o sinal caiu. Sem ela,
--      `sinal_valor` era uma cobranca, nao um pagamento, e nao dava para travar.
--   2. `private.pedido_pode_produzir(pedido)` - responde sim/nao e, quando nao,
--      o motivo. Uma so regra, para a tela e o banco nao divergirem.
--   3. Gatilho antes de `orders` mudar: recusa passar para `preparing` sem o
--      sinal pago e sem o modo fiscal decidido.
--
-- Nao mexer na regra depois: se um dia a regra mudar, entra migration nova.
--
-- Rollback: supabase/volta/20270389000000_sinal_e_modo_fiscal_travam_o_pedido.volta.sql

BEGIN;

set local lock_timeout = '10s';

-- -----------------------------------------------------------------------------
-- 1. O sinal pago passa a ser um fato com data.
--    Fica nulo para o historico: os 988 pedidos de hoje nunca tiveram sinal
--    confirmado, e inventar data para eles seria mentir sobre o pagamento.
-- -----------------------------------------------------------------------------
alter table public.orders
  add column if not exists sinal_pago_em timestamptz;

comment on column public.orders.sinal_pago_em is
  'Quando o Financeiro confirmou que o sinal caiu. Nulo = sinal cobrado e nao pago.';

-- -----------------------------------------------------------------------------
-- 2. A regra, num lugar so.
--    Devolve null quando o pedido pode produzir; senao, o motivo.
-- -----------------------------------------------------------------------------
create or replace function private.pedido_pode_produzir(p_orders public.orders)
returns text
language plpgsql
stable
security definer
set search_path = pg_catalog, public, private
as $fn$
begin
  if coalesce(p_orders.sinal_valor, 0) > 0 and p_orders.sinal_pago_em is null then
    return 'sinal_nao_pago';
  end if;

  if nullif(btrim(coalesce(p_orders.modo_fiscal, '')), '') is null then
    return 'modo_fiscal_sem_decisao';
  end if;

  if nullif(btrim(coalesce(p_orders.modo_fiscal_a_conferir, '')), '') is not null then
    return 'modo_fiscal_a_conferir';
  end if;

  return null;
end
$fn$;

comment on function private.pedido_pode_produzir(public.orders) is
  'Null quando o pedido pode ir para producao; senao o motivo que barra. Usada pelo gatilho e pela tela.';

-- -----------------------------------------------------------------------------
-- 3. O gatilho.
--    So olha o que muda: pedido que ja estava em preparing sem os campos
--    continua onde esta (o historico nao trava), mas qualquer alteracao nova
--    desse pedido passa pela regra.
-- -----------------------------------------------------------------------------
create or replace function private.orders_exige_sinal_e_modo_fiscal()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $fn$
declare
  v_motivo text;
begin
  if new.status is distinct from old.status and new.status = 'preparing' then
    v_motivo := private.pedido_pode_produzir(new);

    if v_motivo = 'sinal_nao_pago' then
      raise exception '[PEDIDO_SEM_SINAL_PAGO] O sinal de % ainda nao foi confirmado pelo Financeiro; o pedido nao vai para producao.', new.id
        using errcode = '22023';
    elsif v_motivo = 'modo_fiscal_sem_decisao' then
      raise exception '[PEDIDO_SEM_MODO_FISCAL] O Financeiro ainda nao decidiu o modo fiscal do pedido %; ele nao vai para producao.', new.id
        using errcode = '22023';
    elsif v_motivo = 'modo_fiscal_a_conferir' then
      raise exception '[PEDIDO_COM_MODO_FISCAL_A_CONFERIR] O modo fiscal do pedido % (%) ainda esta a conferir; ele nao vai para producao.', new.id, new.modo_fiscal_a_conferir
        using errcode = '22023';
    end if;
  end if;

  return new;
end
$fn$;

drop trigger if exists orders_exige_sinal_e_modo_fiscal on public.orders;

create trigger orders_exige_sinal_e_modo_fiscal
  before update of status on public.orders
  for each row
  execute function private.orders_exige_sinal_e_modo_fiscal();

-- -----------------------------------------------------------------------------
-- 4. A tela precisa poder perguntar o motivo sem tentar mover o pedido.
--    So leitura, e so para quem ja enxerga o pedido pela RLS.
-- -----------------------------------------------------------------------------
create or replace function public.pedido_pode_produzir(p_pedido_id uuid)
returns text
language sql
stable
security invoker
set search_path = pg_catalog, public, private
as $fn$
  select private.pedido_pode_produzir(o)
  from public.orders o
  where o.id = p_pedido_id;
$fn$;

comment on function public.pedido_pode_produzir(uuid) is
  'Null quando o pedido pode ir para producao; senao o motivo que barra. So leitura.';

revoke all on function public.pedido_pode_produzir(uuid) from public, anon;
grant execute on function public.pedido_pode_produzir(uuid) to authenticated, service_role;

COMMIT;
