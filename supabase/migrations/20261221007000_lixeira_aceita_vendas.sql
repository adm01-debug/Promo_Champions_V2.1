-- F0043: venda passa a ter exclusão lógica com restauração pela Lixeira.
--
-- A tabela `sales` já tinha deleted_at/deleted_by/delete_reason e a view
-- `sales_with_markup` já filtra `deleted_at IS NULL`, mas as duas RPCs da
-- Lixeira não aceitavam `sales` na allowlist: excluir uma venda era definitivo
-- e não havia como desfazer. Aqui só acrescentamos 'sales' às listas, mantendo
-- intactos o guard de admin/gestor, o actor_mismatch e as mensagens de erro.

CREATE OR REPLACE FUNCTION public.get_deleted_records(p_table_name text, p_limit integer DEFAULT 50)
 RETURNS TABLE(id uuid, deleted_at timestamp with time zone, deleted_by_email text, delete_reason text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sql text;
BEGIN
  IF auth.role() <> 'service_role'
     AND (auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_table_name NOT IN ('clients', 'activities', 'products', 'suppliers', 'teams', 'sales') THEN
    RAISE EXCEPTION 'unsupported_soft_delete_table' USING ERRCODE = '22023';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION 'limit_out_of_range' USING ERRCODE = '22023';
  END IF;

  v_sql := format(
    'SELECT t.id, t.deleted_at, u.email::text, t.delete_reason FROM public.%I AS t LEFT JOIN auth.users AS u ON u.id = t.deleted_by WHERE t.deleted_at IS NOT NULL ORDER BY t.deleted_at DESC LIMIT $1',
    p_table_name
  );
  RETURN QUERY EXECUTE v_sql USING p_limit;
END;
$function$;

CREATE OR REPLACE FUNCTION public.restore_deleted_record(p_table_name text, p_record_id uuid, p_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sql text;
  v_affected integer;
BEGIN
  IF auth.role() <> 'service_role'
     AND (auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF auth.role() <> 'service_role' AND p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'actor_mismatch' USING ERRCODE = '42501';
  END IF;
  IF p_table_name NOT IN ('clients', 'activities', 'products', 'suppliers', 'teams', 'sales') THEN
    RAISE EXCEPTION 'unsupported_soft_delete_table' USING ERRCODE = '22023';
  END IF;

  v_sql := format(
    'UPDATE public.%I SET deleted_at = NULL, deleted_by = NULL, delete_reason = NULL WHERE id = $1 AND deleted_at IS NOT NULL',
    p_table_name
  );
  EXECUTE v_sql USING p_record_id;
  GET DIAGNOSTICS v_affected = ROW_COUNT;
  RETURN v_affected = 1;
END;
$function$;