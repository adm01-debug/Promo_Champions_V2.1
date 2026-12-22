CREATE OR REPLACE FUNCTION private.refresh_ranking_after_sales_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
BEGIN
  IF NOT pg_trigger_depth() > 1 THEN
    PERFORM private.refresh_competitive_ranking();
  END IF;
  RETURN NULL;
END;
$function$
