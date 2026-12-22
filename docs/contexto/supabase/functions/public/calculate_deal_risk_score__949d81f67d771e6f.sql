CREATE OR REPLACE FUNCTION public.calculate_deal_risk_score(p_sale_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sp uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = p_sale_id AND s.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'sale_not_found' USING ERRCODE = 'no_data_found';
  END IF;

  v_sp := public.get_current_salesperson_id();

  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.sales s
       WHERE s.id = p_sale_id
         AND (s.salesperson_id = v_sp OR s.closer_id = v_sp)
     ) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN private.calculate_deal_risk_score(p_sale_id);
END;
$function$
