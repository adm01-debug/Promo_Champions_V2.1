-- VOLTA de 20270393000000_abc_sem_venda_de_teste.sql
-- Restaura bi_abc_vendas e bi_abc_janelas exatamente como estavam antes: sem
-- o filtro NOT s.eh_teste. Corpo copiado de 20261220000100 e 20261220000200.

CREATE OR REPLACE VIEW public.bi_abc_vendas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    s.product_name,
    COALESCE(
      s.client_id::text,
      CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END
    ) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
)
SELECT
  'produto'::text AS eixo,
  ganhas.product_name AS rotulo,
  sum(COALESCE(ganhas.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.product_name IS NOT NULL
GROUP BY ganhas.product_name
UNION ALL
SELECT
  'cliente'::text AS eixo,
  ganhas.cliente_key AS rotulo,
  sum(COALESCE(ganhas.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.cliente_key IS NOT NULL
GROUP BY ganhas.cliente_key;

CREATE OR REPLACE VIEW public.bi_abc_janelas
WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    COALESCE(
      s.client_id::text,
      CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name ELSE NULL END
    ) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status = ANY (ARRAY['completed'::text, 'won'::text, 'closed'::text])
),
janelas AS (
  SELECT
    'recente'::text AS janela,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days' AS inicio,
    max(ganhas.created_at) + interval '00:00:00.001' AS fim
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
  UNION ALL
  SELECT
    'anterior'::text AS janela,
    max(ganhas.created_at) + interval '00:00:00.001' - interval '730 days',
    max(ganhas.created_at) + interval '00:00:00.001' - interval '365 days'
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
)
SELECT
  j.janela,
  g.cliente_key AS rotulo,
  sum(COALESCE(g.amount, 0::numeric)) AS receita,
  count(*) AS vendas,
  max(g.created_at) AS ultima_venda,
  min(j.fim) FILTER (WHERE j.janela = 'recente'::text) AS ancora
FROM janelas j
JOIN ganhas g ON g.created_at >= j.inicio AND g.created_at < j.fim
WHERE g.cliente_key IS NOT NULL
GROUP BY j.janela, g.cliente_key;
