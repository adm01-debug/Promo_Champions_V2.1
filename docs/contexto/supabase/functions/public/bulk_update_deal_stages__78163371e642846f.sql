CREATE OR REPLACE FUNCTION public.bulk_update_deal_stages(p_deal_ids uuid[], p_new_stage text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_updated_count INTEGER;
BEGIN
  IF p_deal_ids IS NULL OR cardinality(p_deal_ids) = 0 THEN
    RETURN 0;
  END IF;

  UPDATE public.sales
     SET status = p_new_stage,
         updated_at = NOW()
   WHERE id = ANY (p_deal_ids)
     AND deleted_at IS NULL;

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  RETURN v_updated_count;
END;
$function$
