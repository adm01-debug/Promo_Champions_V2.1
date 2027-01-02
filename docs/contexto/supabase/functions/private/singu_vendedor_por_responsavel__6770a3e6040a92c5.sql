CREATE OR REPLACE FUNCTION private.singu_vendedor_por_responsavel(p_responsavel text)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF p_responsavel IS NULL OR p_responsavel !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN NULL;
  END IF;
  SELECT s.id INTO v_id
    FROM public.salespeople s
   WHERE s.auth_user_id = p_responsavel::uuid
     AND s.eh_teste IS FALSE
   ORDER BY s.is_active DESC, s.created_at ASC
   LIMIT 1;
  RETURN v_id;
END;
$function$
