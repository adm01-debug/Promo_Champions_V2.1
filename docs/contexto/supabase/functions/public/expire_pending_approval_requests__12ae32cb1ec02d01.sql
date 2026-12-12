CREATE OR REPLACE FUNCTION public.expire_pending_approval_requests()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  UPDATE public.approval_requests
  SET status = 'expired', resolved_at = now()
  WHERE status = 'pending'
    AND expires_at IS NOT NULL
    AND expires_at < now();
$function$
