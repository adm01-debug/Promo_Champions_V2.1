CREATE OR REPLACE FUNCTION private.pedido_minimo_liberado(p_quote_id uuid, p_valor numeric)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.comercial_excecao e
     WHERE e.tipo = 'pedido_minimo'
       AND e.referencia_id = p_quote_id
       AND e.decisao = 'aprovada'
       AND COALESCE(p_valor, 0) >= e.valor_referencia)
$function$
