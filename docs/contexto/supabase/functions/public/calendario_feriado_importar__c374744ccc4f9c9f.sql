CREATE OR REPLACE FUNCTION public.calendario_feriado_importar(_feriados jsonb, _origem text DEFAULT 'departamento_pessoal'::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_item jsonb;
  v_total integer := 0;
  v_data date;
  v_uf text;
BEGIN
  -- Guarda de papel: a função é DEFINER e por isso não é filtrada pela policy
  -- `calendario_feriado_write`. service_role (jobs do Departamento Pessoal) entra sem
  -- usuário no JWT e continua autorizado.
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'FORBIDDEN: importar feriado exige papel admin ou gestor'
      USING ERRCODE = '42501';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(_feriados, '[]'::jsonb)) LOOP
    v_data := NULLIF(v_item->>'data', '')::date;
    v_uf := NULLIF(upper(v_item->>'uf'), '');
    CONTINUE WHEN v_data IS NULL;

    INSERT INTO public.calendario_feriado (data, nome, uf, origem)
    VALUES (v_data, COALESCE(NULLIF(v_item->>'nome', ''), 'Feriado'), v_uf, COALESCE(_origem, 'departamento_pessoal'))
    ON CONFLICT (data, COALESCE(uf, '')) DO UPDATE
      SET nome = EXCLUDED.nome, origem = EXCLUDED.origem;

    v_total := v_total + 1;
  END LOOP;

  RETURN v_total;
END;
$function$
