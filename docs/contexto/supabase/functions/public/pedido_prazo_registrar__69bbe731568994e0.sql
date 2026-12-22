CREATE OR REPLACE FUNCTION public.pedido_prazo_registrar(_order_id uuid, _avaliacao_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_aval public.comercial_politica_avaliacao;
  v_order public.orders;
BEGIN
  SELECT * INTO v_aval FROM public.comercial_politica_avaliacao WHERE id = _avaliacao_id;
  IF v_aval.id IS NULL THEN RAISE EXCEPTION 'avaliacao_inexistente'; END IF;
  IF v_aval.tipo <> 'prazo' THEN RAISE EXCEPTION 'avaliacao_nao_e_de_prazo'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = _order_id;
  IF v_order.id IS NULL THEN RAISE EXCEPTION 'pedido_inexistente'; END IF;

  IF NOT (public.is_admin_or_manager(auth.uid())
          OR v_order.salesperson_id = public.get_current_salesperson_id()) THEN
    RAISE EXCEPTION 'sem_permissao_no_pedido';
  END IF;

  UPDATE public.orders
     SET prazo_prometido = NULLIF(v_aval.resultado->>'data_limite', '')::date,
         inicio_contagem = COALESCE(inicio_contagem, current_date),
         prioridade_producao = COALESCE(v_aval.resultado->>'prioridade', 'normal'),
         prazo_avaliacao_id = v_aval.id,
         updated_at = now()
   WHERE id = _order_id;

  RETURN jsonb_build_object(
    'order_id', _order_id,
    'prazo_prometido', NULLIF(v_aval.resultado->>'data_limite', '')::date,
    'inicio_contagem', current_date,
    'prioridade', COALESCE(v_aval.resultado->>'prioridade', 'normal'));
END;
$function$
