CREATE OR REPLACE FUNCTION public.fn_commission_rate_for(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0, p_month date DEFAULT NULL::date)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.percentage FROM private.fn_commission_rule_for(
    p_salesperson_id, p_category, p_amount, p_month
  ) AS r;
$function$
