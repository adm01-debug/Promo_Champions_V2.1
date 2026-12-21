CREATE OR REPLACE FUNCTION public.fn_icp_sincronizar_faltantes()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'FORBIDDEN: sincronizar ICP exige papel admin ou gestor'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.icp_data (client_id, ramo_atividade)
  SELECT c.id, c.ramo_atividade
    FROM public.clients c
   WHERE c.deleted_at IS NULL
  ON CONFLICT (client_id) DO NOTHING;
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$function$
