-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000400',
-- name='20261220000400_bi_topo_clientes_e_compras_no_banco') existia sem
-- arquivo correspondente neste repo porque a coluna `statements` do ledger
-- está NULL para essa versão. Não foi possível recuperar o DDL textual
-- original; este arquivo documenta o estado ATUAL dos dois objetos via
-- introspecção direta do catálogo (pg_get_functiondef em 2026-12-13) e é
-- IDEMPOTENTE: `CREATE OR REPLACE FUNCTION` não falha se a função já
-- existir com a mesma assinatura.
--
-- OBJETOS:
--   public.bi_top_clientes_do_periodo(p_desde, p_ate, p_limit) — top
--   clientes e top empresas por receita num período, agregado no banco.
--   public.bi_compras_por_fornecedor(p_limit) — total comprado por
--   fornecedor (supplier_orders/supplier_order_items), agregado no banco.
-- Ambas SECURITY INVOKER (sem prosecdef no catálogo).

CREATE OR REPLACE FUNCTION public.bi_top_clientes_do_periodo(
  p_desde timestamp with time zone,
  p_ate timestamp with time zone,
  p_limit integer DEFAULT 10
)
RETURNS TABLE(tipo text, rotulo text, empresa text, receita numeric, pedidos bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION public.bi_top_clientes_do_periodo(timestamp with time zone, timestamp with time zone, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.bi_compras_por_fornecedor(p_limit integer DEFAULT 10)
RETURNS TABLE(fornecedor text, receita numeric, produtos bigint, itens bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION public.bi_compras_por_fornecedor(integer) TO authenticated;
