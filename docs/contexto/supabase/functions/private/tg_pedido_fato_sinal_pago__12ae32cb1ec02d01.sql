CREATE OR REPLACE FUNCTION private.tg_pedido_fato_sinal_pago()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
