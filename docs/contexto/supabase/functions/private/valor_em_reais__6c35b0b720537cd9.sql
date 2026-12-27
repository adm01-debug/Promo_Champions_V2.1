CREATE OR REPLACE FUNCTION private.valor_em_reais(p_valor numeric, p_moeda text, p_taxa numeric)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT round(COALESCE(p_valor, 0)
         * CASE WHEN COALESCE(p_moeda, 'BRL') = 'BRL' THEN 1 ELSE GREATEST(COALESCE(p_taxa, 0), 0) END, 2)
$function$
