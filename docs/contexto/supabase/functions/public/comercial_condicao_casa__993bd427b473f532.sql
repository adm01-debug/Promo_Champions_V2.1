CREATE OR REPLACE FUNCTION public.comercial_condicao_casa(_fatos jsonb, _cond jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_valor numeric;
  v_texto text;
  v_op text := COALESCE(_cond->>'op', 'igual');
  v_alvo text := _cond->>'valor';
  v_lista text[];
BEGIN
  v_valor := public.comercial_fato_numero(_fatos, _cond->>'campo');
  v_texto := lower(COALESCE(_fatos #>> string_to_array(_cond->>'campo', '.'), ''));

  IF v_valor IS NULL AND v_texto = '' AND v_op <> 'nao_existe' THEN
    RETURN false;
  END IF;

  CASE v_op
    WHEN 'igual' THEN RETURN v_texto = lower(v_alvo);
    WHEN 'diferente' THEN RETURN v_texto <> lower(v_alvo);
    WHEN 'maior' THEN RETURN v_valor > v_alvo::numeric;
    WHEN 'maior_igual' THEN RETURN v_valor >= v_alvo::numeric;
    WHEN 'menor' THEN RETURN v_valor < v_alvo::numeric;
    WHEN 'menor_igual' THEN RETURN v_valor <= v_alvo::numeric;
    WHEN 'entre' THEN
      RETURN v_valor BETWEEN (_cond->>'de')::numeric AND (_cond->>'ate')::numeric;
    WHEN 'na_lista' THEN
      SELECT array_agg(lower(trim(x))) INTO v_lista
        FROM jsonb_array_elements_text(COALESCE(_cond->'valores', '[]'::jsonb)) AS x;
      RETURN v_lista IS NOT NULL AND v_texto = ANY (v_lista);
    WHEN 'nao_existe' THEN
      RETURN NOT (_fatos ? (_cond->>'campo'));
    ELSE
      RAISE EXCEPTION 'operador de condicao desconhecido: %', v_op
        USING ERRCODE = '22023';
  END CASE;
END;
$function$
