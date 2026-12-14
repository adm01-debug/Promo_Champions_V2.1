-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000600',
-- name='20261220000600_bi_atividades_agregadas_no_banco') existia sem
-- arquivo correspondente neste repo porque a coluna `statements` do ledger
-- está NULL para essa versão. Não foi possível recuperar o DDL textual
-- original; este arquivo documenta o estado ATUAL dos dois objetos via
-- introspecção direta do catálogo (pg_get_functiondef em 2026-12-13) e é
-- IDEMPOTENTE: `CREATE OR REPLACE FUNCTION` não falha se a função já
-- existir com a mesma assinatura.
--
-- OBJETOS:
--   public.bi_atividades_por_dia(p_desde, p_ate, p_salesperson_id) —
--   contagem diária de atividades (total/call/email/meeting) sobre
--   public.activities, agregada no banco.
--   public.bi_atividades_por_vendedor(p_desde, p_ate) — contagem de
--   atividades por vendedor, incluindo canais (linkedin/whatsapp) e
--   desfechos (connected/scheduled/qualified/no_answer/not_interested),
--   agregada no banco.
-- Ambas SECURITY INVOKER (sem prosecdef no catálogo).

CREATE OR REPLACE FUNCTION public.bi_atividades_por_dia(
  p_desde timestamp with time zone,
  p_ate timestamp with time zone,
  p_salesperson_id uuid DEFAULT NULL::uuid
)
RETURNS TABLE(dia date, total bigint, calls bigint, emails bigint, meetings bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION public.bi_atividades_por_dia(timestamp with time zone, timestamp with time zone, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.bi_atividades_por_vendedor(
  p_desde timestamp with time zone,
  p_ate timestamp with time zone
)
RETURNS TABLE(
  salesperson_id uuid,
  total bigint,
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
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION public.bi_atividades_por_vendedor(timestamp with time zone, timestamp with time zone) TO authenticated;
