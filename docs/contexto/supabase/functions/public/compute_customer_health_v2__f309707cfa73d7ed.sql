CREATE OR REPLACE FUNCTION public.compute_customer_health_v2(_account_id uuid)
 RETURNS TABLE(account_id uuid, health_score integer, ticket_factor integer, nps_factor integer, csat_factor integer, usage_factor integer, renewal_factor integer, recommended_action text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Mesma regra da RLS de accounts: admin/manager ou dono da conta.
  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.accounts a
       WHERE a.id = _account_id
         AND a.owner_id = public.get_current_salesperson_id()
     ) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
    SELECT h.account_id, h.health_score, h.ticket_factor, h.nps_factor,
           h.csat_factor, h.usage_factor, h.renewal_factor, h.recommended_action
    FROM private.compute_customer_health_v2(_account_id) h;
END;
$function$
