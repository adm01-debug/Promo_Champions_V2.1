CREATE OR REPLACE FUNCTION public.comercial_desconto_fila(p_status text DEFAULT 'pending'::text)
 RETURNS TABLE(request_id uuid, quote_id uuid, orcamento text, cliente text, vendedor text, status text, percentual_pedido numeric, percentual_concedido numeric, alcada_percentual numeric, alcada_origem text, valor_original numeric, valor_pedido numeric, custo_total numeric, margem_valor numeric, margem_percentual numeric, abaixo_de_2x_custo boolean, justificativa text, solicitado_em timestamp with time zone, expira_em timestamp with time zone, horas_restantes numeric, decidido_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id,
         r.quote_id,
         COALESCE(q.quote_number, q.title) AS orcamento,
         COALESCE(q.client_name, r.deal_name) AS cliente,
         COALESCE(s.name, 'Vendedor nao identificado') AS vendedor,
         r.status,
         r.percentual_pedido,
         r.percentual_concedido,
         r.alcada_percentual,
         r.alcada_origem,
         r.original_value,
         r.requested_value,
         r.custo_total,
         r.margem_valor,
         r.margem_percentual,
         r.abaixo_de_2x_custo,
         r.justification,
         r.created_at,
         r.expires_at,
         ROUND(GREATEST(EXTRACT(EPOCH FROM (r.expires_at - now())) / 3600.0, 0), 2) AS horas_restantes,
         r.resolved_at
  FROM public.approval_requests r
  LEFT JOIN private.quotes_visiveis q ON q.id = r.quote_id
  LEFT JOIN public.salespeople s ON s.id = q.created_by
  WHERE r.quote_id IS NOT NULL
    -- pedido de desconto de orcamento que a pessoa nao pode ver fica fora da fila
    AND (q.id IS NOT NULL OR NOT EXISTS (SELECT 1 FROM public.quotes t WHERE t.id = r.quote_id))
    AND (p_status IS NULL OR p_status = 'all' OR r.status = p_status)
  ORDER BY (r.status = 'pending') DESC, r.created_at DESC
  LIMIT 200;
END;
$function$
