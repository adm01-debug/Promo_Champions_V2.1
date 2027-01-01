-- is_country_blocked e SECURITY DEFINER e le geo_blocked_regions, cuja RLS
-- permite leitura so a admin/gestor. Sem checagem de chamador, qualquer papel
-- com EXECUTE descobria quais paises estao bloqueados (achado 6 da auditoria
-- de 17/11, docs/agentes/achados-auditoria-261117.md).
--
-- A tela que usa a funcao (useAdminSeguranca) e de admin; a RPC passa a exigir
-- o mesmo papel que a tabela exigiria. Sem chamador autenticado devolve false.
CREATE OR REPLACE FUNCTION public.is_country_blocked(check_country_code text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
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
$function$;

REVOKE ALL ON FUNCTION public.is_country_blocked(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_country_blocked(text) TO authenticated, service_role;