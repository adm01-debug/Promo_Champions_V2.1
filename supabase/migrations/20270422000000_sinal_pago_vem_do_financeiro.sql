-- 20270422000000_sinal_pago_vem_do_financeiro.sql
--
-- Etapa E378, o que faltava para "sem sinal pago nao produz" valer de ponta a ponta:
--   1. o aviso de pagamento do contrato (`titulo.pago`, natureza `sinal`, quitado) passa a gravar
--      `orders.sinal_pago_em`; antes virava so uma linha no historico do pedido;
--   2. sinal decidido so em percentual tambem exige pagamento;
--   3. o pagamento do sinal passa a ser campo do Financeiro, como os demais;
--   4. o aviso antigo `sinal.pago` / `sinal.confirmado` segue a regra de origem dos outros avisos.
--
-- Nao liga a trava: a chave `e378_trava_de_producao` continua como esta.
-- Rollback: supabase/volta/20270422000000_sinal_pago_vem_do_financeiro.volta.sql

BEGIN;

set local lock_timeout = '10s';

-- 1. A regra: valor OU percentual de sinal exige o pagamento.
create or replace function private.pedido_pode_produzir(p_orders public.orders)
returns text
language plpgsql
stable
security definer
set search_path = pg_catalog, public, private
as $fn$
begin
  if greatest(coalesce(p_orders.sinal_valor, 0), coalesce(p_orders.sinal_percentual, 0)) > 0
     and p_orders.sinal_pago_em is null then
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

-- 2. Campos que so o Financeiro define, agora com o pagamento do sinal.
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
    NEW.modo_fiscal_a_conferir := NULL; NEW.sinal_pago_em := NULL;
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.sinal_percentual := OLD.sinal_percentual; NEW.sinal_valor := OLD.sinal_valor;
    NEW.modo_fiscal := OLD.modo_fiscal; NEW.modo_fiscal_versao := OLD.modo_fiscal_versao;
    NEW.modo_fiscal_em := OLD.modo_fiscal_em; NEW.modo_fiscal_motivo := OLD.modo_fiscal_motivo;
    NEW.credit_refusal_reason := OLD.credit_refusal_reason; NEW.modo_fiscal_a_conferir := OLD.modo_fiscal_a_conferir;
    NEW.sinal_pago_em := OLD.sinal_pago_em;
  END IF;
  RETURN NEW;
END;
$$;

revoke all on function private.tg_orders_so_o_financeiro_define() from public, anon, authenticated;

-- Nome antes de `orders_exige_...`: a trava le os campos ja conferidos (gatilhos rodam em ordem de nome).
drop trigger if exists orders_campos_do_financeiro on public.orders;
create trigger orders_campos_do_financeiro
  before insert or update of sinal_percentual, sinal_valor, modo_fiscal, modo_fiscal_versao,
    modo_fiscal_em, modo_fiscal_motivo, credit_refusal_reason, modo_fiscal_a_conferir, sinal_pago_em
  on public.orders
  for each row execute function private.tg_orders_so_o_financeiro_define();

-- 3. `titulo.pago` do sinal quitado. Roda quando o tratador que ja existe grava o fato no pedido:
--    ele confere a origem, acha o pedido e ignora o mesmo pagamento repetido.
create or replace function private.tg_pedido_fato_sinal_pago()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  update public.orders o
     set sinal_pago_em = coalesce(nullif(btrim(coalesce(e.dados->>'pago_em', '')), '')::timestamptz, new.ocorrido_em)
    from public.evento_inbox e
   where e.evento_id = new.evento_id
     and e.tipo = 'titulo.pago'
     and e.dados->>'natureza' = 'sinal'
     and e.dados->>'quitado' = 'true'
     and o.id = new.order_id
     and o.sinal_pago_em is null;
  return null;
end
$fn$;

revoke all on function private.tg_pedido_fato_sinal_pago() from public, anon, authenticated;

drop trigger if exists pedido_fato_sinal_pago on public.pedido_fato;
create trigger pedido_fato_sinal_pago
  after insert on public.pedido_fato
  for each row when (new.tipo = 'titulo.pago')
  execute function private.tg_pedido_fato_sinal_pago();

-- 4. Aviso antigo de sinal: mesma exigencia de origem dos demais avisos do Financeiro.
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

  if coalesce(e.origem, '') !~* private.pedido_retorno_origem('titulo.pago') then
    raise exception 'origem_nao_e_dono: % nao publica %', coalesce(e.origem, 'vazio'), e.tipo;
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

revoke all on function private.sinal_tratar_evento(uuid) from public, anon, authenticated;

COMMIT;
