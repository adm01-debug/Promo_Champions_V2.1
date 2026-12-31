-- Desfaz a 20270415000000 (pais bloqueado so responde a admin).
-- Devolve public.is_country_blocked ao corpo da 20261117070000: sem a
-- checagem de chamador. Nenhuma tabela, coluna ou dado e apagado.
CREATE OR REPLACE FUNCTION public.is_country_blocked(check_country_code text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM geo_blocked_regions
    WHERE country_code = UPPER(check_country_code)
    AND is_active = true
  )
$function$;

GRANT EXECUTE ON FUNCTION public.is_country_blocked(text) TO authenticated, service_role;
