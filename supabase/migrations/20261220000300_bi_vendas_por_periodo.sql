-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000300',
-- name='20261220000300_bi_vendas_por_periodo') existia sem arquivo
-- correspondente neste repo porque a coluna `statements` do ledger está NULL
-- para essa versão. Não foi possível recuperar o DDL textual original; este
-- arquivo documenta o estado ATUAL do objeto via introspecção direta do
-- catálogo (pg_get_functiondef em 2026-12-13) e é IDEMPOTENTE: `CREATE OR
-- REPLACE FUNCTION` não falha se a função já existir com a mesma assinatura.
--
-- OBJETO: function public.bi_vendas_por_periodo(p_desde) — agrega receita e
-- contagem de vendas ganhas por dia/semana/mês, no próprio banco (substitui
-- cálculo de série temporal feito no front). SECURITY INVOKER confirmado no
-- catálogo (pg_proc não tem prosecdef; função roda com privilégios/RLS de
-- quem chama).

CREATE OR REPLACE FUNCTION public.bi_vendas_por_periodo(p_desde timestamp with time zone)
RETURNS TABLE(dia date, semana date, mes date, receita numeric, vendas bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT
    s.created_at::date AS dia,
    date_trunc('week', s.created_at)::date AS semana,
    date_trunc('month', s.created_at)::date AS mes,
    sum(COALESCE(s.amount, 0)) AS receita,
    count(*) AS vendas
  FROM public.sales s
  WHERE s.status IN ('completed', 'won', 'closed')
    AND s.created_at >= p_desde
  GROUP BY 1, 2, 3
$function$;

GRANT EXECUTE ON FUNCTION public.bi_vendas_por_periodo(timestamp with time zone) TO authenticated;
