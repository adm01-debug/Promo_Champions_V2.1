CREATE OR REPLACE FUNCTION public.jsonb_pii_com_separadores(p_alvo text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE
    WHEN p_alvo ~ '^[0-9]{11}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 5) || '-' || substr(p_alvo, 8, 4)
    WHEN p_alvo ~ '^[0-9]{10}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 4) || '-' || substr(p_alvo, 7, 4)
    ELSE ''
  END;
$function$
