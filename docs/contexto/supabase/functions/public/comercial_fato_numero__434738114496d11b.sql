CREATE OR REPLACE FUNCTION public.comercial_fato_numero(_fatos jsonb, _campo text)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE
    WHEN jsonb_typeof(_fatos #> string_to_array(_campo, '.')) = 'number'
      THEN (_fatos #>> string_to_array(_campo, '.'))::numeric
    ELSE NULL
  END;
$function$
