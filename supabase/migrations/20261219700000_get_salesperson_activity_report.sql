-- types-drift: pre-migration
-- Etapa 162 (achado A-24): o relatório de atividades da equipe lia `activities`
-- com `.select('*')` sem paginação e agregava no navegador. Com 2.229 linhas, o
-- PostgREST corta em 1000 e o relatório subnotifica, sem erro na tela.
--
-- Esta RPC agrega no banco: uma linha por vendedor (dezenas), não por atividade.
-- `deleted_at IS NULL` está aqui dentro de propósito (A-130 é o mesmo erro).
--
-- Escopo: admin/gestor vê a equipe inteira; qualquer outro papel vê só a si
-- mesmo (mesma regra da página, que vive sob <Manager>).
--
-- p_start/p_end nulos = últimos 12 meses a partir de now() (o padrão da tela).

CREATE OR REPLACE FUNCTION public.get_salesperson_activity_report(
  p_start timestamptz DEFAULT NULL,
  p_end timestamptz DEFAULT NULL,
  p_salesperson_id uuid DEFAULT NULL
)
RETURNS TABLE (
  salesperson_id uuid,
  salesperson_name text,
  avatar_url text,
  role text,
  total_activities bigint,
  calls bigint,
  emails bigint,
  meetings bigint,
  linkedin bigint,
  whatsapp bigint,
  connected bigint,
  scheduled bigint,
  qualified bigint,
  no_answer bigint,
  not_interested bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start timestamptz := COALESCE(p_start, now() - interval '12 months');
  v_end timestamptz := COALESCE(p_end, now());
  v_is_manager boolean := public.is_admin_or_manager(auth.uid());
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
$$;

COMMENT ON FUNCTION public.get_salesperson_activity_report(timestamptz, timestamptz, uuid) IS
  'Etapa 162: contagens de atividades por vendedor/tipo no periodo, agregadas no banco. Substitui o select(*) paginado em 1000 do PostgREST.';

REVOKE ALL ON FUNCTION public.get_salesperson_activity_report(timestamptz, timestamptz, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_salesperson_activity_report(timestamptz, timestamptz, uuid) TO authenticated, service_role;