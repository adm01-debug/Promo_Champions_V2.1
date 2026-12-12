-- Etapa 164 (A-24): a curva ABC agregava no navegador sobre `sales` inteira.
--
-- src/hooks/bi/useABCAnalysis.ts baixava toda venda ganha (amount, produto,
-- cliente, created_at) e somava no cliente. Com `sales` em 957 linhas isso
-- ainda cabe no teto de 1000 do PostgREST, mas na primeira venda que passar do
-- teto a curva passa a ser calculada sobre um recorte silencioso — e o total
-- exibido cai sem aviso.
--
-- A view entrega a agregação pronta: uma linha por produto e uma linha por
-- cliente, mais o balde do que nao tem produto/cliente. A classificacao A/B/C
-- fica onde ja estava (src/lib/abc ou classifyABC no gancho): ela depende de
-- percentual acumulado e o resultado precisa ser identico ao de hoje.
--
-- Recorte identico ao do gancho:
--   - status IN WON_SALE_STATUSES = ('completed','won','closed')  (src/constants/index.ts:73)
--   - identidade do cliente por client_id; client_name so como chave quando
--     client_id e nulo e como rotulo de exibicao — o gancho faz o mesmo em
--     resolveSaleClient (useABCAnalysis.ts:64) e o rotulo continua vindo de
--     `clients` no navegador.
--
-- Nenhuma linha de dado e tocada e nenhum grant muda: a view e
-- security_invoker, entao a RLS de public.sales continua valendo para quem
-- consulta (mesmo padrao de 20261210110000_rivalidades_leem_a_chave_que_o_sistema_grava.sql:26).

CREATE OR REPLACE VIEW public.bi_abc_vendas
    WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    s.product_name,
    COALESCE(s.client_id::text,
             CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name END) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status IN ('completed', 'won', 'closed')
)
SELECT
  'produto'::text AS eixo,
  ganhas.product_name AS rotulo,
  sum(COALESCE(ganhas.amount, 0)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.product_name IS NOT NULL
GROUP BY ganhas.product_name

UNION ALL

SELECT
  'cliente'::text AS eixo,
  ganhas.cliente_key AS rotulo,
  sum(COALESCE(ganhas.amount, 0)) AS receita,
  count(*) AS vendas,
  max(ganhas.created_at) AS ultima_venda
FROM ganhas
WHERE ganhas.cliente_key IS NOT NULL
GROUP BY ganhas.cliente_key;

COMMENT ON VIEW public.bi_abc_vendas IS
  'Etapa 164 (A-24): receita e vendas por produto e por cliente sobre as vendas ganhas. Substitui a agregacao de public.sales feita no navegador em src/hooks/bi/useABCAnalysis.ts.';