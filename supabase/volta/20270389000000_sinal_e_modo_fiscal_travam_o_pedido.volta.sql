-- 20270389000000_sinal_e_modo_fiscal_travam_o_pedido.volta.sql
-- Desfaz a trava do sinal e do modo fiscal.
--
-- Este arquivo NAO fica em supabase/migrations: ali ele viraria a proxima
-- mudanca e anularia a trava.
--
-- Rodar com: psql -v ON_ERROR_STOP=1 --single-transaction -f <este arquivo>

BEGIN;

drop trigger if exists orders_exige_sinal_e_modo_fiscal on public.orders;
drop function if exists private.orders_exige_sinal_e_modo_fiscal();
drop function if exists private.pedido_pode_produzir(public.orders);
drop function if exists public.pedido_pode_produzir(uuid);

-- A coluna fica: pode guardar conferencia do Financeiro que ja aconteceu.
-- Apagar perderia o fato de que o sinal foi confirmado.
comment on column public.orders.sinal_pago_em is
  'Trava desfeita (20270389). O campo segue guardando quando o Financeiro confirmou o sinal.';

COMMIT;
