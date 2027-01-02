CREATE OR REPLACE FUNCTION private.pedido_pode_produzir(p_orders orders)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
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
$function$
