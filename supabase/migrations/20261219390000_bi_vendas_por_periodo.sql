-- Etapa 165 (A-24), parte 1: o grafico de vendas por periodo (7d/30d/90d)
-- baixava as vendas ganhas do periodo e agrupava no navegador.
--
-- src/hooks/sales/useSalesChartData.ts:23 fazia select('amount, created_at')
-- sobre `sales` e montava as chaves em memoria. Aqui o agrupamento vem pronto;
-- o gancho so formata o rotulo (pt-BR) e preenche os buracos com zero, que
-- continua sendo trabalho de tela.
--
-- Duas chaves por linha para nao mudar nenhum rotulo:
--   - dia    = date_trunc('day')       → 7d agrupa por "EEE" (dia da semana)
--   - semana = segunda-feira da semana → 30d agrupa por "Sem N"
--   - mes    = date_trunc('month')     → 90d agrupa por "MMM"
-- A janela devolvida comeca em p_desde: e o gancho quem recorta o periodo.
--
-- Nenhuma linha e tocada e nenhum grant muda (security_invoker, como na 164).

CREATE OR REPLACE FUNCTION public.bi_vendas_por_periodo(p_desde timestamptz)
RETURNS TABLE (
  dia        date,
  semana     date,
  mes        date,
  receita    numeric,
  vendas     bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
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
$fn$;

COMMENT ON FUNCTION public.bi_vendas_por_periodo(timestamptz) IS
  'Etapa 165 (A-24): receita ganha por dia, semana (segunda-feira) e mes a partir de p_desde. Substitui o agrupamento de public.sales feito em src/hooks/sales/useSalesChartData.ts.';

-- SECURITY INVOKER mantem a RLS de public.sales valendo para quem chama; o
-- grant so libera o papel logado, como no resto do schema.
GRANT EXECUTE ON FUNCTION public.bi_vendas_por_periodo(timestamptz) TO authenticated;