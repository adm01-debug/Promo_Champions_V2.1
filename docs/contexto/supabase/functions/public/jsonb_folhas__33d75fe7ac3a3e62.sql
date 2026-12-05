CREATE OR REPLACE FUNCTION public.jsonb_folhas(p_valor jsonb)
 RETURNS TABLE(caminho jsonb, chave text, valor text)
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  v_pendentes jsonb[] := ARRAY[p_valor];
  v_caminhos  jsonb[] := ARRAY['{}'::jsonb];
  v_atual     jsonb;
  v_caminho   jsonb;
  v_tipo      text;
  v_k         text;
  v_v         jsonb;
  v_idx       int;
BEGIN
  WHILE coalesce(array_length(v_pendentes, 1), 0) > 0 LOOP
    v_atual     := v_pendentes[1];
    v_caminho   := v_caminhos[1];
    v_pendentes := v_pendentes[2:];
    v_caminhos  := v_caminhos[2:];

    IF v_atual IS NULL THEN CONTINUE; END IF;
    v_tipo := jsonb_typeof(v_atual);

    IF v_tipo = 'object' THEN
      FOR v_k, v_v IN SELECT key, value FROM jsonb_each(v_atual) LOOP
        IF jsonb_typeof(v_v) = 'string' THEN
          caminho := v_caminho || to_jsonb(v_k);
          chave   := v_k;
          valor   := v_v #>> '{}';
          RETURN NEXT;
        ELSIF jsonb_typeof(v_v) IN ('object', 'array') THEN
          v_pendentes := v_pendentes || v_v;
          v_caminhos  := v_caminhos  || (v_caminho || to_jsonb(v_k));
        END IF;
      END LOOP;
    ELSIF v_tipo = 'array' THEN
      v_idx := 0;
      FOR v_v IN SELECT value FROM jsonb_array_elements(v_atual) LOOP
        IF jsonb_typeof(v_v) IN ('object', 'array') THEN
          v_pendentes := v_pendentes || v_v;
          v_caminhos  := v_caminhos  || (v_caminho || to_jsonb(v_idx));
        END IF;
        v_idx := v_idx + 1;
      END LOOP;
    END IF;
  END LOOP;
  RETURN;
END;
$function$
