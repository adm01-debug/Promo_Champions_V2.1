CREATE OR REPLACE FUNCTION public.channel_credentials_limpa_segredos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public._internal_secrets
  WHERE key LIKE 'channel_credentials:' || OLD.id::text || ':%';
  RETURN OLD;
END;
$function$
