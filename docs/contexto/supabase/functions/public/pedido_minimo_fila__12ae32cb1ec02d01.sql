CREATE OR REPLACE FUNCTION public.pedido_minimo_fila()
 RETURNS TABLE(id uuid, quote_id uuid, numero text, cliente text, valor numeric, motivo text, decisao text, observacao text, created_at timestamp with time zone, decidido_em timestamp with time zone, pode_decidir boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
DECLARE
  v_decide boolean := public.pode_decidir_pedido_minimo();
BEGIN
  IF NOT (v_decide OR COALESCE(public.pode_aprovar_comercial(), false)) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT e.id, e.referencia_id,
           COALESCE(NULLIF(btrim(q.quote_number), ''), q.title)::text,
           q.client_name::text, e.valor_referencia, e.motivo,
           COALESCE(e.decisao, 'pendente'), e.observacao, e.created_at, e.decidido_em,
           v_decide AND COALESCE(e.decisao, 'pendente') = 'pendente'
             AND e.solicitado_por IS DISTINCT FROM auth.uid()
      FROM public.comercial_excecao e
      LEFT JOIN public.quotes q ON q.id = e.referencia_id
     WHERE e.tipo = 'pedido_minimo'
     ORDER BY (COALESCE(e.decisao, 'pendente') = 'pendente') DESC, e.created_at DESC
     LIMIT 100;
END;
$function$
