-- [Etapa 165 — 04-PLANO.md] Agregar no banco as metricas de closer e de vendedor.
--
-- PROBLEMA (Achado A-24)
-- `useCloserMetrics` (3 consultas), `useCloserPipeline`, `useTopClosers` e
-- `useSalesInsights` baixavam `sales` linha a linha para somar no navegador.
-- `useSalesInsights` chegava a pedir a venda ganha de TODO o historico (sem
-- filtro de periodo) so para contar recompra por cliente: a resposta cresce com
-- o tempo, e a conta roda em cada visitante da tela.
--
-- CORRECAO
-- Duas agregacoes no banco, ambas SECURITY INVOKER (a RLS de `sales` continua
-- valendo para quem chama, igual a consulta direta que elas substituem):
--
--   bi_vendas_por_status(p_salesperson_ids, p_desde, p_ate, p_statuses)
--     agrupa por (vendedor, status) sobre `created_at`. Serve metricas de
--     conversao por periodo e o pipeline do closer (~20 linhas em vez de N).
--
--   bi_vendas_ganhas_por_cliente(p_desde, p_ate, p_statuses)
--     agrupa por (cliente, vendedor) sobre `closed_at` e so status ganho.
--     Serve ticket medio, recompra e o ranking de closers do mes.
--
-- Decisoes registradas:
--  * `closed_at` e `created_at` ficam em funcoes separadas de proposito: um
--    `CASE` escolhendo a coluna de data por parametro impediria o uso de indice
--    e devolveria a varredura que esta etapa existe para evitar.
--  * `coalesce(p_desde, '-infinity')` mantem o filtro sargable; `IS NULL OR`
--    sobre a coluna de data nao e.
--  * Sem `p_statuses` a funcao devolve todos os status — e o que a tela de
--    conversao precisa (ela conta cada etapa do funil).
--  * Nenhuma linha existente e alterada por esta migration.

CREATE OR REPLACE FUNCTION public.bi_vendas_por_status(
  p_salesperson_ids uuid[]     DEFAULT NULL,
  p_desde           timestamptz DEFAULT NULL,
  p_ate             timestamptz DEFAULT NULL,
  p_statuses        text[]      DEFAULT NULL
)
RETURNS TABLE (vendedor_id uuid, status text, deals bigint, valor numeric)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $fn$
  SELECT s.salesperson_id AS vendedor_id,
         s.status,
         count(*)::bigint AS deals,
         coalesce(sum(s.amount), 0)::numeric AS valor
    FROM public.sales s
   WHERE s.created_at >= coalesce(p_desde, '-infinity'::timestamptz)
     AND s.created_at <= coalesce(p_ate,   'infinity'::timestamptz)
     AND (p_salesperson_ids IS NULL OR s.salesperson_id = ANY (p_salesperson_ids))
     AND (p_statuses        IS NULL OR s.status           = ANY (p_statuses))
   GROUP BY s.salesperson_id, s.status;
$fn$;

COMMENT ON FUNCTION public.bi_vendas_por_status(uuid[], timestamptz, timestamptz, text[]) IS
  'Agrega vendas por vendedor e status sobre created_at (etapa 165, A-24). SECURITY INVOKER: respeita a RLS de sales.';

CREATE OR REPLACE FUNCTION public.bi_vendas_ganhas_por_cliente(
  p_desde    timestamptz DEFAULT NULL,
  p_ate      timestamptz DEFAULT NULL,
  p_statuses text[]      DEFAULT ARRAY['completed', 'won', 'closed']
)
RETURNS TABLE (cliente text, vendedor_id uuid, compras bigint, valor numeric)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $fn$
  SELECT s.client_name AS cliente,
         s.salesperson_id AS vendedor_id,
         count(*)::bigint AS compras,
         coalesce(sum(s.amount), 0)::numeric AS valor
    FROM public.sales s
   WHERE s.closed_at >= coalesce(p_desde, '-infinity'::timestamptz)
     AND s.closed_at <= coalesce(p_ate,   'infinity'::timestamptz)
     AND s.status = ANY (p_statuses)
     AND s.client_name IS NOT NULL
   GROUP BY s.client_name, s.salesperson_id;
$fn$;

COMMENT ON FUNCTION public.bi_vendas_ganhas_por_cliente(timestamptz, timestamptz, text[]) IS
  'Agrega venda ganha por cliente e vendedor sobre closed_at (etapa 165, A-24). SECURITY INVOKER: respeita a RLS de sales.';

REVOKE ALL ON FUNCTION public.bi_vendas_por_status(uuid[], timestamptz, timestamptz, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bi_vendas_ganhas_por_cliente(timestamptz, timestamptz, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bi_vendas_por_status(uuid[], timestamptz, timestamptz, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bi_vendas_ganhas_por_cliente(timestamptz, timestamptz, text[]) TO authenticated, service_role;