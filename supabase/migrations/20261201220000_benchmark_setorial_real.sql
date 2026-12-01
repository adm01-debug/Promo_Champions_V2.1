-- get_industry_benchmark_stats deixa de devolver constantes.
--
-- CAUSA
-- A funcao, criada em 20260524194411, e um stub: devolve
--   Volume 75 un, Conversao 10.5 %, Frequencia 3.8 ped/mes, Satisfacao 85 pts
-- sempre, ignorando _company_ids e _days (linhas 70-76 daquele arquivo). E o
-- consumidor somava mais invencao: src/hooks/bi/useClientVsIndustry.ts:39
-- fixava `client: 85` com o comentario "Mock client value for now", e o
-- fallback das linhas 46-74 devolvia um conjunto inteiro fabricado
-- (Volume 85 vs 72, Conversao 12.4 vs 10.8, Frequencia 4.2 vs 3.5,
-- Satisfacao 92 vs 88).
--
-- Isso aparece em tela no painel "Cliente x Setor"
-- (src/components/bi/ClientVsIndustryComparison.tsx) e, pior, entra no dossie
-- PDF do cliente (src/hooks/bi/useBIDossierExport.ts:12,20) — numero inventado
-- em documento que vai para o cliente.
--
-- DECISAO
-- A assinatura NAO muda: a mesma funcao passa a calcular a media por empresa
-- do conjunto recebido. Assim o front compara maca com maca chamando duas
-- vezes — uma com ARRAY[cliente] (valor do proprio cliente) e outra com os
-- clientes do mesmo ramo (media do setor) — sem precisar de uma segunda funcao
-- com outra definicao de metrica, que foi justamente o que gerou o mock.
--
-- METRICAS, todas na janela de _days dias:
--   Volume (un)       media, por cliente com orcamento, da soma de
--                     quote_items.quantity dos orcamentos nao excluidos.
--   Conversao (%)     orcamentos com sale_id preenchido sobre o total de
--                     orcamentos do conjunto (sale_id e o vinculo real
--                     orcamento -> venda neste schema).
--   Frequencia        media, por cliente com pedido, de pedidos por mes
--   (ped/mes)         (count / (_days / 30)).
--   Satisfacao        media de nps_surveys.score (0 a 10) das vendas desses
--   (NPS 0-10)        clientes, so respostas com score preenchido. A unidade
--                     muda de 'pts' para 'NPS 0-10' porque o dado real e NPS:
--                     manter 'pts' numa escala 0-100 inventada era parte do
--                     problema.
--
-- Metrica sem dado na janela NAO entra no resultado — melhor o painel mostrar
-- menos linhas do que uma linha com numero fabricado. Por isso o front precisa
-- lidar com lista curta ou vazia (e passa a lidar, nesta mesma PR).
--
-- SECURITY DEFINER mantido de proposito: o calculo agrega varias empresas do
-- ramo e so devolve media agregada, nunca linha. Com INVOKER, a RLS de
-- quotes/sales recortaria o conjunto por vendedor e cada usuario veria um
-- "setor" diferente. Nenhuma coluna de linha sai da funcao.

CREATE OR REPLACE FUNCTION public.get_industry_benchmark_stats(
  _company_ids uuid[],
  _days integer DEFAULT 180
)
RETURNS TABLE (
  metric_name text,
  industry_avg numeric,
  unit text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH parametros AS (
    SELECT
      now() - make_interval(days => GREATEST(COALESCE(_days, 180), 1)) AS inicio,
      GREATEST(COALESCE(_days, 180), 1) / 30.0 AS meses
  ),
  empresas AS (
    SELECT DISTINCT id FROM unnest(COALESCE(_company_ids, '{}'::uuid[])) AS id
    WHERE id IS NOT NULL
  ),
  volume_por_cliente AS (
    SELECT q.client_id, SUM(qi.quantity)::numeric AS unidades
    FROM public.quotes q
    JOIN public.quote_items qi ON qi.quote_id = q.id
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
    GROUP BY q.client_id
  ),
  conversao AS (
    SELECT
      COUNT(*) FILTER (WHERE q.sale_id IS NOT NULL)::numeric
        * 100 / NULLIF(COUNT(*), 0) AS pct
    FROM public.quotes q
    JOIN empresas e ON e.id = q.client_id
    CROSS JOIN parametros p
    WHERE q.created_at >= p.inicio
      AND q.deleted_at IS NULL
  ),
  pedidos_por_cliente AS (
    SELECT o.client_id, COUNT(*)::numeric / (SELECT meses FROM parametros) AS por_mes
    FROM public.orders o
    JOIN empresas e ON e.id = o.client_id
    CROSS JOIN parametros p
    WHERE o.created_at >= p.inicio
    GROUP BY o.client_id
  ),
  satisfacao AS (
    SELECT AVG(n.score)::numeric AS media
    FROM public.nps_surveys n
    JOIN public.sales s ON s.id = n.sale_id
    JOIN empresas e ON e.id = s.client_id
    CROSS JOIN parametros p
    WHERE n.score IS NOT NULL
      AND COALESCE(n.responded_at, n.created_at) >= p.inicio
  )
  SELECT m.metric_name, round(m.valor, 2) AS industry_avg, m.unit
  FROM (
    SELECT 'Volume'::text      AS metric_name,
           (SELECT AVG(unidades) FROM volume_por_cliente) AS valor,
           'un'::text          AS unit,
           1                   AS ordem
    UNION ALL
    SELECT 'Conversão'::text, (SELECT pct FROM conversao), '%'::text, 2
    UNION ALL
    SELECT 'Frequência'::text, (SELECT AVG(por_mes) FROM pedidos_por_cliente),
           'ped/mês'::text, 3
    UNION ALL
    SELECT 'Satisfação'::text, (SELECT media FROM satisfacao), 'NPS 0-10'::text, 4
  ) m
  WHERE m.valor IS NOT NULL
  ORDER BY m.ordem;
$function$;

COMMENT ON FUNCTION public.get_industry_benchmark_stats(uuid[], integer) IS
  'Media por empresa das 4 metricas de benchmark no periodo, calculada de quotes/quote_items/orders/nps_surveys. '
  'Chamar com ARRAY[cliente] da o valor do proprio cliente; com os clientes do ramo, a media do setor. '
  'Metrica sem dado na janela nao e devolvida (nunca devolve constante). '
  'SECURITY DEFINER: agrega varias empresas e devolve apenas media, nunca linha.';

REVOKE ALL ON FUNCTION public.get_industry_benchmark_stats(uuid[], integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_industry_benchmark_stats(uuid[], integer)
  TO authenticated, service_role;
