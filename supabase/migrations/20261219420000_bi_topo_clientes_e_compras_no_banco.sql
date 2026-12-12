-- Etapa 166 (A-24) — o BI deixa de somar no navegador.
--
-- `src/hooks/bi/useBITopClients.ts` baixava a venda ganha do mes, o cadastro
-- inteiro de `clients`, todas as `supplier_orders`, todas as
-- `supplier_order_items` e todos os `suppliers` para somar 10 clientes, 10
-- empresas e 10 fornecedores. Em base grande isso e varredura completa a cada
-- abertura do painel.
--
-- As duas funcoes abaixo fazem a soma no banco, respeitando a RLS das tabelas
-- base (SECURITY INVOKER) e limitadas ao ranking que a tela mostra.

-- Etapa 166 (A-24): as duas listas "top" de cliente/empresa do BI por mes
-- somavam a venda ganha do mes no navegador (src/hooks/bi/useBITopClients.ts:53).
--
-- A chave e o `client_name` da venda, e o gancho cruza com `clients.name`
-- (case-insensitive) para descobrir a empresa. Aqui a soma ja vem pronta; o
-- gancho continua rotulando, porque o mapa de empresa exige ler `clients`.
--
-- O gancho ordena por receita e mostra 10; a RPC devolve os dois eixos
-- (cliente e empresa) para a mesma janela, ja ordenados, limitados por p_limit.
--
-- `clients.name` pode repetir; nesse caso o gancho pega a ultima ocorrencia do
-- mapa. Por isso a empresa usa max(company) por nome normalizado — o mesmo
-- valor para todos os nomes que so casam com uma linha so.

CREATE OR REPLACE FUNCTION public.bi_top_clientes_do_periodo(
  p_desde timestamptz,
  p_ate   timestamptz,
  p_limit integer DEFAULT 10
)
RETURNS TABLE (
  tipo          text,
  rotulo        text,
  empresa       text,
  receita       numeric,
  pedidos       bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
  WITH ganhas AS (
    SELECT
      s.client_name,
      s.amount,
      lower(s.client_name) AS nome_normalizado
    FROM public.sales s
    WHERE s.status IN ('completed', 'won', 'closed')
      AND s.created_at >= p_desde
      AND s.created_at <= p_ate
      AND s.client_name IS NOT NULL
  ),
  por_cliente AS (
    SELECT
      g.client_name AS rotulo,
      max(NULLIF(c.company, '')) AS empresa,
      sum(COALESCE(g.amount, 0)) AS receita,
      count(*) AS pedidos
    FROM ganhas g
    LEFT JOIN public.clients c ON lower(c.name) = g.nome_normalizado
    GROUP BY g.client_name
  ),
  por_empresa AS (
    SELECT
      COALESCE(max(NULLIF(c.company, '')), 'Sem empresa') AS rotulo,
      NULL::text AS empresa,
      sum(COALESCE(g.amount, 0)) AS receita,
      count(*) AS pedidos
    FROM ganhas g
    LEFT JOIN public.clients c ON lower(c.name) = g.nome_normalizado
    GROUP BY COALESCE(NULLIF(c.company, ''), 'Sem empresa')
  ),
  por_cliente_limitado AS (
    SELECT * FROM por_cliente ORDER BY receita DESC LIMIT p_limit
  ),
  por_empresa_limitado AS (
    SELECT * FROM por_empresa ORDER BY receita DESC LIMIT p_limit
  )
  SELECT 'cliente'::text, pc.rotulo, pc.empresa, pc.receita, pc.pedidos
    FROM por_cliente_limitado pc
  UNION ALL
  SELECT 'empresa'::text, pe.rotulo, pe.empresa, pe.receita, pe.pedidos
    FROM por_empresa_limitado pe
$fn$;

COMMENT ON FUNCTION public.bi_top_clientes_do_periodo(timestamptz, timestamptz, integer) IS
  'Etapa 166 (A-24): receita e pedidos ganhos por cliente e por empresa na janela. Substitui a agregacao de public.sales em src/hooks/bi/useBITopClients.ts.';

GRANT EXECUTE ON FUNCTION public.bi_top_clientes_do_periodo(timestamptz, timestamptz, integer) TO authenticated;
-- Compras por fornecedor: o gancho baixava todas as linhas de
-- `supplier_orders`, `supplier_order_items` e `suppliers` sem janela nem limite
-- (src/hooks/bi/useBITopClients.ts:53) para somar 10 fornecedores.
-- Aqui a soma ja vem pronta e limitada.

CREATE OR REPLACE FUNCTION public.bi_compras_por_fornecedor(p_limit integer DEFAULT 10)
RETURNS TABLE (
  fornecedor     text,
  receita        numeric,
  produtos       bigint,
  itens          bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $fn$
  WITH por_pedido AS (
    SELECT
      so.id,
      so.supplier_id,
      COALESCE(so.total_amount, 0) AS total_amount,
      count(DISTINCT soi.product_id) AS produtos,
      COALESCE(sum(soi.quantity), 0) AS itens
    FROM public.supplier_orders so
    LEFT JOIN public.supplier_order_items soi ON soi.order_id = so.id
    GROUP BY so.id, so.supplier_id, so.total_amount
  )
  SELECT
    COALESCE(sup.name, 'Sem fornecedor') AS fornecedor,
    sum(pp.total_amount) AS receita,
    sum(pp.produtos) AS produtos,
    sum(pp.itens) AS itens
  FROM por_pedido pp
  LEFT JOIN public.suppliers sup ON sup.id = pp.supplier_id
  GROUP BY COALESCE(sup.name, 'Sem fornecedor')
  ORDER BY receita DESC
  LIMIT p_limit
$fn$;

COMMENT ON FUNCTION public.bi_compras_por_fornecedor(integer) IS
  'Etapa 166 (A-24): receita, produtos distintos e itens comprados por fornecedor. Substitui a agregacao de supplier_orders/supplier_order_items em src/hooks/bi/useBITopClients.ts.';

GRANT EXECUTE ON FUNCTION public.bi_compras_por_fornecedor(integer) TO authenticated;