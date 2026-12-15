CREATE OR REPLACE FUNCTION public.comercial_horas_uteis_somar(p_base timestamp with time zone, p_horas numeric)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_restante numeric := GREATEST(COALESCE(p_horas, 0), 0);
  v_atual timestamptz := COALESCE(p_base, now());
  v_local timestamp;
  v_dow integer;
  v_abre time := time '08:00';
  v_fecha time := time '18:00';
  v_disponivel numeric;
BEGIN
  IF v_restante = 0 THEN
    RETURN v_atual;
  END IF;

  v_local := v_atual AT TIME ZONE 'America/Sao_Paulo';

  LOOP
    v_dow := EXTRACT(ISODOW FROM v_local)::integer;

    IF v_dow >= 6 THEN
      v_local := (v_local::date + (8 - v_dow)) + v_abre;
      CONTINUE;
    END IF;

    IF v_local::time >= v_fecha THEN
      v_local := (v_local::date + 1) + v_abre;
      CONTINUE;
    END IF;

    IF v_local::time < v_abre THEN
      v_local := v_local::date + v_abre;
    END IF;

    v_disponivel := EXTRACT(EPOCH FROM (v_fecha - v_local::time)) / 3600.0;

    IF v_restante <= v_disponivel THEN
      v_local := v_local + make_interval(secs => (v_restante * 3600)::double precision);
      RETURN v_local AT TIME ZONE 'America/Sao_Paulo';
    END IF;

    v_restante := v_restante - v_disponivel;
    v_local := (v_local::date + 1) + v_abre;
  END LOOP;
END;
$function$
