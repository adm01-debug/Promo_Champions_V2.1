-- A curva ABC somava venda de teste (item F0369 de docs/DECISOES_PENDENTES_DO_DONO.md).
--
-- Medido em producao em 31/12/2026: das 551 vendas com status ganho, 551 eram
-- eh_teste (R$ 3.738.842,84) e nenhuma era real. As views liam public.sales sem
-- o filtro, entao produto e cliente de demonstracao apareciam no topo da curva e
-- o relatorio mostrava receita que nao existe.
--
-- A gamificacao, o ranking e as metas ja ignoravam eh_teste; a curva ABC era a
-- ultima leitura que somava tudo. O filtro entra na CTE ganhas, que alimenta as
-- duas views, para que produto, cliente e janela de periodo contem a mesma base.
--
-- Muda so o DDL das duas views: nenhum dado e tocado. Desfazer em
-- supabase/volta/20270391000000_bi_abc_sem_venda_de_teste.volta.sql.

CREATE OR REPLACE VIEW public.bi_abc_vendas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT s.amount, s.product_name,
    COALESCE(s.client_id::text, CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END) AS cliente_key,
    s.client_name, s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
    AND NOT s.eh_teste
)
SELECT 'produto'::text AS eixo, ganhas.product_name AS rotulo,
  sum(COALESCE(ganhas.amount, 0)) AS receita, count(*) AS vendas, max(ganhas.created_at) AS ultima_venda
FROM ganhas WHERE ganhas.product_name IS NOT NULL GROUP BY ganhas.product_name
UNION ALL
SELECT 'cliente'::text AS eixo, ganhas.cliente_key AS rotulo,
  sum(COALESCE(ganhas.amount, 0)) AS receita, count(*) AS vendas, max(ganhas.created_at) AS ultima_venda
FROM ganhas WHERE ganhas.cliente_key IS NOT NULL GROUP BY ganhas.cliente_key;

CREATE OR REPLACE VIEW public.bi_abc_janelas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT s.amount,
    COALESCE(s.client_id::text, CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END) AS cliente_key,
    s.client_name, s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
    AND NOT s.eh_teste
),
janelas AS (
  SELECT 'recente'::text AS janela,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days' AS inicio,
    max(ganhas.created_at) + interval '00:00:00.001' AS fim
  FROM ganhas HAVING max(ganhas.created_at) IS NOT NULL
  UNION ALL
  SELECT 'anterior'::text,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '730 days',
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days'
  FROM ganhas HAVING max(ganhas.created_at) IS NOT NULL
)
SELECT j.janela, g.cliente_key AS rotulo, sum(COALESCE(g.amount, 0)) AS receita,
  count(*) AS vendas, max(g.created_at) AS ultima_venda,
  min(j.fim) FILTER (WHERE j.janela = 'recente'::text) AS ancora
FROM janelas j JOIN ganhas g ON g.created_at >= j.inicio AND g.created_at < j.fim
WHERE g.cliente_key IS NOT NULL GROUP BY j.janela, g.cliente_key;

GRANT SELECT ON public.bi_abc_vendas TO authenticated;
GRANT SELECT ON public.bi_abc_janelas TO authenticated;
