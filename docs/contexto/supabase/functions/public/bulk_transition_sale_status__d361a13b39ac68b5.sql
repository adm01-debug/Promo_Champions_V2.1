CREATE OR REPLACE FUNCTION public.bulk_transition_sale_status(p_sale_ids uuid[], p_new_status text, OUT p_updated integer, OUT p_skipped jsonb)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
  v_skipped jsonb := '[]'::jsonb;
  v_updated integer := 0;
BEGIN
  IF p_sale_ids IS NULL OR cardinality(p_sale_ids) = 0 THEN
    RETURN;
  END IF;

  IF p_new_status IS NULL OR btrim(p_new_status) = '' THEN
    RAISE EXCEPTION 'p_new_status obrigatorio' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  FOREACH v_id IN ARRAY p_sale_ids LOOP
    BEGIN
      PERFORM public.transition_sale_status(v_id, p_new_status, NULL);
      v_updated := v_updated + 1;
    EXCEPTION WHEN OTHERS THEN
      v_skipped := v_skipped || jsonb_build_object(
        'sale_id', v_id,
        'motivo', SQLERRM
      );
    END;
  END LOOP;

  p_updated := v_updated;
  p_skipped := v_skipped;
END;
$function$
