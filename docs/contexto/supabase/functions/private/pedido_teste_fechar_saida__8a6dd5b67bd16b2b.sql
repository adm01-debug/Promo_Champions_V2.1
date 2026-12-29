CREATE OR REPLACE FUNCTION private.pedido_teste_fechar_saida(p_order_number text, p_quem text)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  WITH f AS (UPDATE private.pedido_teste_saida SET fechada_em = clock_timestamp(), fechada_por = p_quem WHERE order_number = p_order_number AND fechada_em IS NULL RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM f)
$function$
