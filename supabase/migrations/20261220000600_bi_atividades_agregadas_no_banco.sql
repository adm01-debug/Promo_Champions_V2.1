-- Etapa 162 — relatorio de atividades da equipe deixa de truncar em 1000 linhas.
--
-- `src/hooks/sales/useSalespersonActivityReport.ts:70` baixava
-- `activities.select('*')` inteiro do periodo e `:177` (useActivityTrend) baixava
-- `created_at, activity_type` do periodo. O PostgREST corta a resposta no
-- `max_rows` (1000 por padrao) sem avisar: acima disso o painel subconta
-- atividades, taxa de conexao e produtividade por dia, sem erro nenhum.
--
-- Aqui a contagem e feita no banco, entao o volume devolvido e o numero de
-- vendedores (ou de dias), nao o numero de atividades.

CREATE OR REPLACE FUNCTION public.bi_atividades_por_vendedor(
  p_desde timestamptz,
  p_ate   timestamptz
)
RETURNS TABLE (
  salesperson_id   uuid,
  total            bigint,
  calls            bigint,
  emails           bigint,
  meetings         bigint,
  linkedin         bigint,
  whatsapp         bigint,
  connected        bigint,
  scheduled        bigint,
  qualified        bigint,
  no_answer        bigint,
  not_interested   bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
  SELECT
    a.salesperson_id,
    count(*) AS total,
    count(*) FILTER (WHERE a.activity_type = 'call') AS calls,
    count(*) FILTER (WHERE a.activity_type = 'email') AS emails,
    count(*) FILTER (WHERE a.activity_type = 'meeting') AS meetings,
    count(*) FILTER (WHERE a.activity_type = 'linkedin') AS linkedin,
    count(*) FILTER (WHERE a.activity_type = 'whatsapp') AS whatsapp,
    count(*) FILTER (WHERE a.outcome = 'connected') AS connected,
    count(*) FILTER (WHERE a.outcome = 'scheduled') AS scheduled,
    count(*) FILTER (WHERE a.outcome = 'qualified') AS qualified,
    count(*) FILTER (WHERE a.outcome = 'no_answer') AS no_answer,
    count(*) FILTER (WHERE a.outcome = 'not_interested') AS not_interested
  FROM public.activities a
  WHERE a.deleted_at IS NULL
    AND a.salesperson_id IS NOT NULL
    AND a.created_at >= p_desde
    AND a.created_at <= p_ate
  GROUP BY a.salesperson_id
$fn$;

COMMENT ON FUNCTION public.bi_atividades_por_vendedor(timestamptz, timestamptz) IS
  'Etapa 162: contagem de atividades e desfechos por vendedor na janela. Substitui o select("*") de public.activities em src/hooks/sales/useSalespersonActivityReport.ts:70, que truncava em 1000 linhas.';

CREATE OR REPLACE FUNCTION public.bi_atividades_por_dia(
  p_desde          timestamptz,
  p_ate            timestamptz,
  p_salesperson_id uuid DEFAULT NULL
)
RETURNS TABLE (
  dia      date,
  total    bigint,
  calls    bigint,
  emails   bigint,
  meetings bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
  SELECT
    (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
    count(*) AS total,
    count(*) FILTER (WHERE a.activity_type = 'call') AS calls,
    count(*) FILTER (WHERE a.activity_type = 'email') AS emails,
    count(*) FILTER (WHERE a.activity_type = 'meeting') AS meetings
  FROM public.activities a
  WHERE a.deleted_at IS NULL
    AND a.created_at >= p_desde
    AND a.created_at <= p_ate
    AND (p_salesperson_id IS NULL OR a.salesperson_id = p_salesperson_id)
  GROUP BY 1
$fn$;

COMMENT ON FUNCTION public.bi_atividades_por_dia(timestamptz, timestamptz, uuid) IS
  'Etapa 162: atividades por dia no fuso da operacao. Substitui a leitura de public.activities em src/hooks/sales/useSalespersonActivityReport.ts:177 (useActivityTrend), que truncava em 1000 linhas.';

GRANT EXECUTE ON FUNCTION public.bi_atividades_por_vendedor(timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bi_atividades_por_dia(timestamptz, timestamptz, uuid) TO authenticated;