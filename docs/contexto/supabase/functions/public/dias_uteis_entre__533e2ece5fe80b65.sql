CREATE OR REPLACE FUNCTION public.dias_uteis_entre(_de date, _ate date, _uf text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE
    WHEN _de IS NULL OR _ate IS NULL THEN NULL
    ELSE (
      SELECT count(*)::integer
        FROM generate_series(
               LEAST(_de, _ate) + 1,
               GREATEST(_de, _ate),
               interval '1 day') AS d
       WHERE public.eh_dia_util(d::date, _uf)
    ) * CASE WHEN _ate >= _de THEN 1 ELSE -1 END
  END;
$function$
