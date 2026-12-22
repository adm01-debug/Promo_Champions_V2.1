CREATE OR REPLACE FUNCTION public.comercial_desconto_avaliar_vendedor(p_quote_id uuid, p_percentual numeric)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT public.comercial_desconto_avaliar(p_quote_id, p_percentual, NULL, NULL)
         - 'custo_total' - 'margem_valor' - 'margem_percentual' - 'abaixo_de_2x_custo'
$function$
