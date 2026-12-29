CREATE OR REPLACE FUNCTION public.alteracao_pedido_listar(p_order_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, order_id uuid, quote_id uuid, numero text, cliente text, vendedor text, itens jsonb, prazo_anterior date, prazo_novo date, outras_mudancas text, valor_anterior numeric, valor_novo numeric, motivo text, status text, solicitado_em timestamp with time zone, aprovada_em timestamp with time zone, encerrada_em timestamp with time zone, pedi_eu boolean, posso_confirmar boolean, posso_cancelar boolean, areas_para_decidir text[], decisoes jsonb, prazo_em timestamp with time zone, atrasada boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_areas   text[] := private.alteracao_pedido_areas_de(auth.uid());
  v_gestao  boolean := public.pode_aprovar_comercial();
  v_vend    uuid := public.get_current_salesperson_id();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT a.id, a.order_id, o.quote_id, o.order_number, COALESCE(q.client_name, c.name), s.name, a.itens,
         a.prazo_anterior, a.prazo_novo, a.outras_mudancas, a.valor_anterior, a.valor_novo,
         a.motivo, a.status, a.solicitado_em, a.aprovada_em, a.encerrada_em,
         COALESCE(a.solicitado_por = v_uid, false),
         a.status = 'aguardando_cliente' AND (v_gestao OR COALESCE(o.salesperson_id = v_vend, false)),
         a.status IN ('em_aprovacao', 'aguardando_cliente') AND (v_gestao OR COALESCE(a.solicitado_por = v_uid, false)),
         CASE WHEN a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM v_uid
                   AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                    WHERE d.alteracao_id = a.id AND d.aprovador = v_uid)
              THEN ARRAY(SELECT x FROM unnest(v_areas) x
                          WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                             WHERE d.alteracao_id = a.id AND d.area = x))
              ELSE '{}'::text[] END,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('area', d.area, 'aprovou', d.aprovou,
                                                       'observacao', d.observacao, 'decidido_em', d.decidido_em)
                                    ORDER BY d.decidido_em)
                     FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id), '[]'::jsonb),
         a.prazo_em, a.status = 'em_aprovacao' AND now() > a.prazo_em
    FROM public.alteracao_pedido a
    JOIN private.orders_visiveis o ON o.id = a.order_id
    LEFT JOIN private.quotes_visiveis q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   WHERE (p_order_id IS NULL OR a.order_id = p_order_id)
     AND (v_gestao OR cardinality(v_areas) > 0 OR a.solicitado_por = v_uid OR o.salesperson_id = v_vend)
   ORDER BY (a.status IN ('em_aprovacao', 'aguardando_cliente')) DESC, a.solicitado_em DESC
   LIMIT 100;
END;
$function$
