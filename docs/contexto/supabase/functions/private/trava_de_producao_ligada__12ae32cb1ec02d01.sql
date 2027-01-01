CREATE OR REPLACE FUNCTION private.trava_de_producao_ligada()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select coalesce(
    (select lower(btrim(c.value #>> '{}')) = 'ligada'
       from public.app_config c
      where c.key = 'e378_trava_de_producao'),
    false);
$function$
