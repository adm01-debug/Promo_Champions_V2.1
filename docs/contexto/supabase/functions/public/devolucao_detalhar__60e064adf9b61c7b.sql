CREATE OR REPLACE FUNCTION public.devolucao_detalhar(p_caso_id uuid)
 RETURNS TABLE(id uuid, order_id uuid, numero text, cliente text, vendedor text, tipo text, situacao text, desfecho text, motivo text, aberto_em timestamp with time zone, encerrado_em timestamp with time zone, itens jsonb, frentes jsonb, historico jsonb, posso_mudar boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid  uuid := auth.uid();
  v_vend uuid := public.get_current_salesperson_id();
  v_gestao boolean := public.is_admin_or_manager(v_uid);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT c.id, c.order_id, o.order_number, COALESCE(q.client_name, cl.name), s.name, c.tipo, c.situacao,
         c.desfecho, c.motivo, c.aberto_em, c.encerrado_em,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name,
                     'quantidade', i.quantidade, 'quantidade_no_pedido', oi.quantity) ORDER BY oi.product_name)
                     FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = c.id), '[]'::jsonb),
         COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao,
                     'observacao', f.observacao, 'versao', f.versao, 'atualizado_em', f.atualizado_em)
                                   ORDER BY f.frente)
                     FROM public.devolucao_frente f WHERE f.caso_id = c.id), '[]'::jsonb),
         COALESCE((SELECT jsonb_agg(jsonb_build_object('id', h.id, 'frente', h.frente, 'de', h.de_situacao,
                     'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao, 'quem', pr.nome) ORDER BY h.quando, (h.frente IS NULL))
                     FROM public.devolucao_historico h
                     LEFT JOIN LATERAL (SELECT COALESCE(u.raw_user_meta_data->>'name', u.email) AS nome FROM auth.users u WHERE u.id = h.quem) pr ON true
                    WHERE h.caso_id = c.id), '[]'::jsonb),
         c.situacao IN ('aberta', 'em_andamento')
           AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend))
    FROM public.devolucao_caso c
    JOIN public.orders o ON o.id = c.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients cl ON cl.id = c.client_id
    LEFT JOIN public.salespeople s ON s.id = c.salesperson_id
   WHERE c.id = p_caso_id
     AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend));
END;
$function$
