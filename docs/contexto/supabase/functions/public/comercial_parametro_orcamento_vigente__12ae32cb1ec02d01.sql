CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_vigente()
 RETURNS TABLE(validade_dias integer, pedido_minimo numeric, pedido_minimo_modo text, alteracao_aprovacao_horas integer, alteracao_aprovacao_modo text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT p.validade_dias, p.pedido_minimo, p.pedido_minimo_modo,
         p.alteracao_aprovacao_horas, p.alteracao_aprovacao_modo
    FROM public.comercial_parametro_orcamento p
   ORDER BY p.id DESC
   LIMIT 1
$function$
