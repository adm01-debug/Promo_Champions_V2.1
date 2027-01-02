-- Volta de 20270422000000_sinal_pago_vem_do_financeiro.sql: devolve as funcoes e os gatilhos ao estado anterior.
-- Nenhum dado e apagado: `orders.sinal_pago_em` ja gravado permanece.

BEGIN;

set local lock_timeout = '10s';

drop trigger if exists pedido_fato_sinal_pago on public.pedido_fato;
drop function if exists private.tg_pedido_fato_sinal_pago();
drop trigger if exists orders_campos_do_financeiro on public.orders;

CREATE OR REPLACE FUNCTION private.tg_orders_so_o_financeiro_define()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Pedido nasce antes da analise: nada disto vem de quem o cria.
    NEW.sinal_percentual := NULL; NEW.sinal_valor := NULL; NEW.modo_fiscal := NULL; NEW.modo_fiscal_versao := NULL;
    NEW.modo_fiscal_em := NULL; NEW.modo_fiscal_motivo := NULL; NEW.credit_refusal_reason := NULL;
    NEW.modo_fiscal_a_conferir := NULL;
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.sinal_percentual := OLD.sinal_percentual; NEW.sinal_valor := OLD.sinal_valor;
    NEW.modo_fiscal := OLD.modo_fiscal; NEW.modo_fiscal_versao := OLD.modo_fiscal_versao;
    NEW.modo_fiscal_em := OLD.modo_fiscal_em; NEW.modo_fiscal_motivo := OLD.modo_fiscal_motivo;
    NEW.credit_refusal_reason := OLD.credit_refusal_reason; NEW.modo_fiscal_a_conferir := OLD.modo_fiscal_a_conferir;
  END IF;
  RETURN NEW;
END;
$$;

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

create or replace function private.sinal_tratar_evento(p_evento_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $fn$
declare
  e         public.evento_inbox%rowtype;
  v_pedido  text;
  v_valor   numeric;
  v_quando  timestamptz;
  v_ret     jsonb;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  v_pedido := coalesce(
    nullif(btrim(coalesce(e.ids->>'pedido', '')), ''),
    nullif(btrim(coalesce(e.ids->>'champions_pedido_id', '')), ''));

  if v_pedido is null or v_pedido !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception '[SINAL_SEM_PEDIDO] O evento % chegou sem o identificador do pedido.', e.tipo
      using errcode = '22023';
  end if;

  v_valor  := nullif(btrim(coalesce(e.dados->>'valor', '')), '')::numeric;
  v_quando := coalesce(nullif(btrim(coalesce(e.dados->>'confirmado_em', '')), '')::timestamptz,
                       nullif(btrim(coalesce(e.dados->>'pago_em', '')), '')::timestamptz,
                       e.ocorrido_em);

  v_ret := public.sinal_confirmar_por_evento(v_pedido::uuid, v_valor, v_quando, e.origem, p_evento_id);

  return v_ret || jsonb_build_object('tratador', 'champions', 'tipo', e.tipo);
end
$fn$;

COMMIT;
