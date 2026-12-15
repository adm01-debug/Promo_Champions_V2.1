CREATE OR REPLACE FUNCTION public.tg_quote_approval_evidence_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.sender_email := lower(btrim(NEW.sender_email));
  IF auth.uid() IS NOT NULL THEN
    NEW.uploaded_by := auth.uid();
  END IF;
  NEW.override_by := NULL;
  NEW.override_reason := NULL;
  NEW.override_at := NULL;
  RETURN NEW;
END;
$function$
