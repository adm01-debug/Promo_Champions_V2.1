CREATE OR REPLACE FUNCTION public.comercial_politica_escolher_regra(_regras jsonb, _fatos jsonb)
 RETURNS TABLE(regra_indice integer, saidas jsonb)
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_regra jsonb;
  v_cond jsonb;
  v_casa boolean;
  v_i integer := 0;
BEGIN
  FOR v_regra IN
    SELECT r FROM jsonb_array_elements(COALESCE(_regras, '[]'::jsonb)) AS r
    ORDER BY COALESCE((r->>'ordem')::integer, 0)
  LOOP
    v_i := v_i + 1;
    v_casa := true;
    FOR v_cond IN
      SELECT c FROM jsonb_array_elements(COALESCE(v_regra->'condicoes', '[]'::jsonb)) AS c
    LOOP
      IF NOT public.comercial_condicao_casa(_fatos, v_cond) THEN
        v_casa := false;
        EXIT;
      END IF;
    END LOOP;
    IF v_casa THEN
      regra_indice := v_i;
      saidas := COALESCE(v_regra->'saidas', '{}'::jsonb);
      RETURN NEXT;
      RETURN;
    END IF;
  END LOOP;
  regra_indice := NULL;
  saidas := NULL;
  RETURN NEXT;
END;
$function$
