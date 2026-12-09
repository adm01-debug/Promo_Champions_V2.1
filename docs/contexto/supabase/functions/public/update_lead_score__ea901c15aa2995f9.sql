CREATE OR REPLACE FUNCTION public.update_lead_score(client_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_score integer;
  v_caller_sp uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  v_caller_sp := public.get_current_salesperson_id();

  -- Mesmas regras da RLS de clients: admin/manager, dono (user_id) ou carteira.
  IF NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.clients c
       WHERE c.id = update_lead_score.client_id
         AND (
           c.user_id = auth.uid()
           OR EXISTS (
             SELECT 1 FROM public.client_portfolio cp
             WHERE cp.client_id = c.id AND cp.salesperson_id = v_caller_sp
           )
         )
     ) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT
    COALESCE((SELECT COUNT(*) FROM public.sales s
              WHERE s.client_id = update_lead_score.client_id AND s.deleted_at IS NULL), 0) * 10
    + COALESCE((SELECT COUNT(*) FROM public.activities a
                WHERE a.client_id = update_lead_score.client_id AND a.deleted_at IS NULL), 0) * 5
    + CASE WHEN EXISTS (SELECT 1 FROM public.activities a
                        WHERE a.client_id = update_lead_score.client_id
                          AND a.deleted_at IS NULL
                          AND a.created_at > now() - interval '7 days')
           THEN 20 ELSE 0 END
  INTO v_score;

  UPDATE public.clients SET lead_score = v_score WHERE id = update_lead_score.client_id;
END;
$function$
