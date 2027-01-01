CREATE OR REPLACE FUNCTION public.is_country_blocked(check_country_code text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_admin_or_manager() THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM geo_blocked_regions
    WHERE country_code = UPPER(check_country_code)
    AND is_active = true
  );
END;
$function$
