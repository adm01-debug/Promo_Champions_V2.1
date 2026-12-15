CREATE OR REPLACE FUNCTION public.dias_uteis_subtrair(_fim date, _dias integer, _uf text DEFAULT NULL::text)
 RETURNS date
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_data date := _fim;
  v_falta integer := GREATEST(COALESCE(_dias, 0), 0);
BEGIN
  IF _fim IS NULL THEN RETURN NULL; END IF;
  WHILE v_falta > 0 LOOP
    v_data := v_data - 1;
    IF public.eh_dia_util(v_data, _uf) THEN v_falta := v_falta - 1; END IF;
  END LOOP;
  RETURN v_data;
END;
$function$
