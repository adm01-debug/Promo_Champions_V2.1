CREATE OR REPLACE FUNCTION public.update_lead_score(client_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_score INT;
  v_caller_sp uuid;
BEGIN
  v_caller_sp := get_current_salesperson_id();
  IF NOT is_admin_or_manager(auth.uid())
     AND (v_caller_sp IS NULL OR NOT EXISTS (
       SELECT 1 FROM public.clients c
       WHERE c.id = client_id
         AND (c.owner_id = v_caller_sp OR c.created_by = v_caller_sp)
     )) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT
    (COALESCE(sale_count, 0) * 10) +
    (COALESCE(activity_count, 0) * 5) +
    (CASE WHEN last_contact > NOW() - INTERVAL '7 days' THEN 20 ELSE 0 END)
  INTO v_score
  FROM (
    SELECT
      COUNT(DISTINCT s.id) AS sale_count,
      COUNT(DISTINCT a.id) AS activity_count,
      MAX(a.created_at)    AS last_contact
    FROM public.clients c
    LEFT JOIN public.sales s      ON s.client_id = c.id
    LEFT JOIN public.activities a ON a.client_id = c.id
    WHERE c.id = client_id
  ) stats;

  UPDATE public.clients SET lead_score = v_score WHERE id = client_id;
END;
$function$
