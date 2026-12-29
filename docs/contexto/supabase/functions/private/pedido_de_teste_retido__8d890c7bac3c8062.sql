CREATE OR REPLACE FUNCTION private.pedido_de_teste_retido(p_order_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT private.pedido_e_de_teste(p_order_id)
     AND NOT EXISTS (SELECT 1 FROM private.pedido_teste_saida s
                      WHERE s.order_id = p_order_id AND s.fechada_em IS NULL AND clock_timestamp() >= s.aberta_em AND clock_timestamp() < s.vale_ate)
$function$
