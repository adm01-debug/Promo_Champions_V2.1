-- Painel de pontualidade sem venda de teste.
--
-- Medido em 23/12/2026: 95 dos 812 pedidos na janela de 180 dias eram massa
-- de teste (12%). O painel conta atraso, pedido em aberto e pedido entregue
-- no prazo, entao com teste dentro a taxa de pontualidade do dono sai errada.
--
-- SEM DDL: INTENCIONAL -- o corpo novo e o antigo mais o filtro eh_teste.
--
-- Corrige tambem um erro que derrubava o painel inteiro: a media de atraso dos
-- fornecedores fazia (timestamptz - timestamptz)::numeric, que no Postgres da
-- 'cannot cast type interval to numeric'. Com isso public.prazo_pontualidade_painel
-- levantava excecao para qualquer admin/gestor. Medido em 23/12/2026: a chamada
-- direta em producao retornava esse erro. Passa a dividir a diferenca por 1 dia.
CREATE OR REPLACE FUNCTION public.prazo_pontualidade_painel(_dias integer DEFAULT 180)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_resumo jsonb;
BEGIN
  IF NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao';
  END IF;

  WITH base AS (
    SELECT o.id,
           o.prazo_prometido,
           (SELECT min(e.created_at)::date
              FROM public.order_status_events e
             WHERE e.order_id = o.id AND e.status = 'delivered') AS entregue_em
      FROM public.orders o
     WHERE o.created_at >= (current_date - GREATEST(COALESCE(_dias, 180), 1))
       AND o.status <> 'cancelled'
       AND o.eh_teste = false
  ), clas AS (
    SELECT *,
           CASE WHEN prazo_prometido IS NULL THEN 'a_confirmar'
                WHEN entregue_em IS NULL THEN 'em_aberto'
                WHEN entregue_em <= prazo_prometido THEN 'no_prazo'
                ELSE 'atrasado' END AS situacao,
           CASE WHEN prazo_prometido IS NOT NULL AND entregue_em IS NOT NULL
                THEN public.dias_uteis_entre(prazo_prometido, entregue_em) END AS atraso_uteis
      FROM base
  )
  SELECT jsonb_build_object(
    'periodo_dias', GREATEST(COALESCE(_dias, 180), 1),
    'pedidos', count(*),
    'no_prazo', count(*) FILTER (WHERE situacao = 'no_prazo'),
    'atrasados', count(*) FILTER (WHERE situacao = 'atrasado'),
    'em_aberto', count(*) FILTER (WHERE situacao = 'em_aberto'),
    'a_confirmar', count(*) FILTER (WHERE situacao = 'a_confirmar'),
    'pct_no_prazo', round(
      100.0 * count(*) FILTER (WHERE situacao = 'no_prazo')
      / NULLIF(count(*) FILTER (WHERE situacao IN ('no_prazo', 'atrasado')), 0), 1),
    'atraso_medio_uteis', round(avg(atraso_uteis) FILTER (WHERE atraso_uteis > 0), 1)
  ) INTO v_resumo
  FROM clas;

  RETURN v_resumo || jsonb_build_object(
    'fornecedores', COALESCE((
      SELECT jsonb_agg(x)
        FROM (
          SELECT s.name AS fornecedor,
                 count(*)::integer AS pedidos,
                 count(*) FILTER (WHERE so.actual_delivery <= so.expected_delivery)::integer AS no_prazo,
                 round(avg(extract(epoch FROM (so.actual_delivery - so.expected_delivery)) / 86400.0)::numeric, 1) AS atraso_medio
            FROM public.supplier_orders so
            JOIN public.suppliers s ON s.id = so.supplier_id
           WHERE so.expected_delivery IS NOT NULL
             AND so.actual_delivery IS NOT NULL
             AND so.order_date >= (current_date - GREATEST(COALESCE(_dias, 180), 1))
           GROUP BY s.name
           ORDER BY count(*) DESC
           LIMIT 20
        ) x), '[]'::jsonb),
    'excecoes', COALESCE((
      SELECT jsonb_object_agg(COALESCE(decisao, 'pendente'), n)
        FROM (
          SELECT decisao, count(*)::integer AS n
            FROM public.comercial_excecao
           WHERE tipo = 'prazo'
             AND created_at >= (now() - make_interval(days => GREATEST(COALESCE(_dias, 180), 1)))
           GROUP BY decisao
        ) y), '{}'::jsonb));
END;
$function$;
