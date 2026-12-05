CREATE OR REPLACE FUNCTION public.archive_old_activities(p_days_old integer DEFAULT 365)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_archived_count INTEGER;
BEGIN
  UPDATE public.activities
     SET deleted_at = NOW(),
         delete_reason = COALESCE(delete_reason, 'archived_automaticamente')
   WHERE deleted_at IS NULL
     AND created_at < NOW() - make_interval(days => GREATEST(p_days_old, 1));

  GET DIAGNOSTICS v_archived_count = ROW_COUNT;
  RETURN v_archived_count;
END;
$function$
