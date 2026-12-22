CREATE OR REPLACE FUNCTION public.eh_dia_util(_data date, _uf text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT _data IS NOT NULL
     AND EXTRACT(isodow FROM _data) < 6
     AND NOT EXISTS (
       SELECT 1 FROM public.calendario_feriado f
        WHERE f.data = _data
          AND (f.uf IS NULL OR (_uf IS NOT NULL AND f.uf = upper(_uf)))
     );
$function$
