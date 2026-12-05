CREATE OR REPLACE FUNCTION public.jsonb_pii_reescrever(p_valor jsonb, p_chaves text[], p_alvos text[], p_nome text)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  v_tipo text := jsonb_typeof(p_valor);
  v_res  jsonb;
  v_k    text;
  v_v    jsonb;
  v_arr  jsonb := '[]'::jsonb;
BEGIN
  IF p_valor IS NULL THEN RETURN NULL; END IF;

  IF v_tipo = 'object' THEN
    v_res := '{}'::jsonb;
    FOR v_k, v_v IN SELECT key, value FROM jsonb_each(p_valor) LOOP
      IF jsonb_typeof(v_v) = 'string'
         AND lower(v_k) = ANY(p_chaves)
         AND ((v_v #>> '{}') = ANY(p_alvos)
              -- Telefone costuma vir formatado; compara tambem so os digitos.
              OR (regexp_replace(v_v #>> '{}', '\D', '', 'g') <> ''
                  AND regexp_replace(v_v #>> '{}', '\D', '', 'g') = ANY(p_alvos))) THEN
        v_res := v_res || jsonb_build_object(v_k, p_nome);
      ELSE
        v_res := v_res || jsonb_build_object(v_k, public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome));
      END IF;
    END LOOP;
    RETURN v_res;
  END IF;

  IF v_tipo = 'array' THEN
    FOR v_v IN SELECT value FROM jsonb_array_elements(p_valor) LOOP
      v_arr := v_arr || jsonb_build_array(public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome));
    END LOOP;
    RETURN v_arr;
  END IF;

  RETURN p_valor;
END;
$function$
