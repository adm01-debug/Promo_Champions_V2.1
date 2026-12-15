CREATE OR REPLACE FUNCTION public.fn_commission_rates_for_salespeople(p_ids uuid[])
 RETURNS TABLE(salesperson_id uuid, rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT i.id, r.rule_id, r.percentage
  FROM unnest(COALESCE(p_ids, ARRAY[]::uuid[])) AS i(id)
  LEFT JOIN LATERAL private.fn_commission_rule_for(i.id, NULL, 0, NULL) AS r ON true;
$function$
