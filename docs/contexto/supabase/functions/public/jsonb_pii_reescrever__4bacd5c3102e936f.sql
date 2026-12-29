CREATE OR REPLACE FUNCTION public.jsonb_pii_reescrever(p_valor jsonb, p_chaves text[], p_alvos text[], p_nome text)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  v_tipo  text;
  v_chave text;
  v_v     jsonb;
  v_txt   text;
  v_novo  jsonb;
  v_dig   text[];
BEGIN
  IF p_valor IS NULL THEN
    RETURN NULL;
  END IF;

  -- Alvos so com digitos, uma vez por chamada. O regexp_replace do valor so e
  -- executado quando existe algum alvo numerico (telefone formatado).
  v_dig := ARRAY(SELECT regexp_replace(a, '\D', '', 'g')
                   FROM unnest(p_alvos) AS a
                  WHERE a ~ '[0-9]' AND regexp_replace(a, '\D', '', 'g') <> '');

  v_tipo := jsonb_typeof(p_valor);

  IF v_tipo = 'object' THEN
    v_novo := p_valor;
    FOR v_chave, v_v IN SELECT key, value FROM jsonb_each(p_valor) LOOP
      IF lower(v_chave) = ANY(p_chaves) AND jsonb_typeof(v_v) = 'string' THEN
        v_txt := v_v #>> '{}';
        IF (v_txt = ANY(p_alvos))
           OR (coalesce(array_length(v_dig, 1), 0) > 0
               AND regexp_replace(v_txt, '\D', '', 'g') <> ''
               AND regexp_replace(v_txt, '\D', '', 'g') = ANY(v_dig)) THEN
          v_novo := jsonb_set(v_novo, ARRAY[v_chave], to_jsonb(p_nome), false);
        END IF;
      ELSIF jsonb_typeof(v_v) IN ('object', 'array') THEN
        v_novo := jsonb_set(v_novo, ARRAY[v_chave],
                            public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome),
                            false);
      END IF;
    END LOOP;
    RETURN v_novo;

  ELSIF v_tipo = 'array' THEN
    SELECT coalesce(jsonb_agg(
             CASE
               WHEN jsonb_typeof(e.v) IN ('object', 'array')
                 THEN public.jsonb_pii_reescrever(e.v, p_chaves, p_alvos, p_nome)
               ELSE e.v
             END ORDER BY e.ord), '[]'::jsonb)
      INTO v_novo
      FROM jsonb_array_elements(p_valor) WITH ORDINALITY AS e(v, ord);
    RETURN v_novo;
  END IF;

  RETURN p_valor;
END;
$function$
