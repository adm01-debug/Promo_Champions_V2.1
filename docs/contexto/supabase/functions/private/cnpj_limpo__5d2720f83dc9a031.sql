CREATE OR REPLACE FUNCTION private.cnpj_limpo(p text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
DECLARE
  v text := upper(regexp_replace(COALESCE(p, ''), '[^0-9A-Za-z]', '', 'g'));
  c_pesos constant int[] := ARRAY[6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  v_soma int;
  v_dv   int;
BEGIN
  -- Aceita o CNPJ alfanumerico (2026): valor do caractere = codigo ASCII - 48.
  IF v !~ '^[0-9A-Z]{12}[0-9]{2}$' OR v ~ '^(.)\1+$' THEN
    RETURN NULL;
  END IF;
  FOR n IN 12..13 LOOP
    SELECT sum((ascii(substr(v, i, 1)) - 48) * c_pesos[13 - n + i]) INTO v_soma FROM generate_series(1, n) i;
    v_dv := CASE WHEN v_soma % 11 < 2 THEN 0 ELSE 11 - v_soma % 11 END;
    IF v_dv <> substr(v, n + 1, 1)::int THEN
      RETURN NULL;
    END IF;
  END LOOP;
  RETURN v;
END;
$function$
