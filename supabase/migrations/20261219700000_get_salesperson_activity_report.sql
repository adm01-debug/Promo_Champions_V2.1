-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219700000'
-- name='20261219700000_get_salesperson_activity_report', com `statements`
-- NULL (texto original da migration não ficou gravado). Este arquivo
-- documenta o estado atual via introspecção do catálogo (pg_get_functiondef,
-- medido em 2026-12-13), não foi possível recuperar o DDL textual original.
--
-- OBJETO IDENTIFICADO: public.get_salesperson_activity_report(p_start, p_end,
-- p_salesperson_id) — relatório agregado de atividades por vendedor
-- (chamadas, e-mails, reuniões, linkedin, whatsapp) e por desfecho
-- (conectado, agendado, qualificado, sem resposta, sem interesse) na janela
-- informada (default: últimos 12 meses). Admin/gestor vê todos os vendedores
-- ativos; vendedor comum só vê a si mesmo (e só pode filtrar por si mesmo em
-- p_salesperson_id).
CREATE OR REPLACE FUNCTION public.get_salesperson_activity_report(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone, p_salesperson_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(salesperson_id uuid, salesperson_name text, avatar_url text, role text, total_activities bigint, calls bigint, emails bigint, meetings bigint, linkedin bigint, whatsapp bigint, connected bigint, scheduled bigint, qualified bigint, no_answer bigint, not_interested bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_start timestamptz := COALESCE(p_start, now() - interval '12 months');
  v_end timestamptz := COALESCE(p_end, now());
  v_is_manager boolean := public.is_admin_or_manager();
  v_self uuid := public.get_current_salesperson_id();
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  IF NOT v_is_manager AND p_salesperson_id IS NOT NULL AND p_salesperson_id <> v_self THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    sp.id,
    sp.name,
    sp.avatar_url,
    sp.role::text,
    count(a.id),
    count(a.id) FILTER (WHERE a.activity_type = 'call'),
    count(a.id) FILTER (WHERE a.activity_type = 'email'),
    count(a.id) FILTER (WHERE a.activity_type = 'meeting'),
    count(a.id) FILTER (WHERE a.activity_type = 'linkedin'),
    count(a.id) FILTER (WHERE a.activity_type = 'whatsapp'),
    count(a.id) FILTER (WHERE a.outcome = 'connected'),
    count(a.id) FILTER (WHERE a.outcome = 'scheduled'),
    count(a.id) FILTER (WHERE a.outcome = 'qualified'),
    count(a.id) FILTER (WHERE a.outcome = 'no_answer'),
    count(a.id) FILTER (WHERE a.outcome = 'not_interested')
  FROM public.salespeople sp
  LEFT JOIN public.activities a
    ON a.salesperson_id = sp.id
   AND a.deleted_at IS NULL
   AND a.created_at >= v_start
   AND a.created_at <= v_end
  WHERE sp.is_active = true
    AND (v_is_manager OR sp.id = v_self)
    AND (p_salesperson_id IS NULL OR sp.id = p_salesperson_id)
  GROUP BY sp.id, sp.name, sp.avatar_url, sp.role
  ORDER BY count(a.id) DESC;
END;
$function$;

-- Grants mínimos (confirmados via has_function_privilege): authenticated e
-- service_role executam; anon não.
GRANT EXECUTE ON FUNCTION public.get_salesperson_activity_report(timestamptz, timestamptz, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_salesperson_activity_report(timestamptz, timestamptz, uuid) TO service_role;
