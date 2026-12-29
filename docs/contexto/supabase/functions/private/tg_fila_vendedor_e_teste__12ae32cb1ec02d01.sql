CREATE OR REPLACE FUNCTION private.tg_fila_vendedor_e_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_dp text;
BEGIN
  IF private.pedido_de_teste_retido(NEW.order_id) THEN
    PERFORM private.pedido_de_teste_avisar_gestao(NEW.order_id);
    RETURN NULL;
  END IF;
  SELECT v.dp_colaborador_id INTO v_dp
    FROM public.orders o JOIN private.vendedor_dp v ON v.salesperson_id = o.salesperson_id
   WHERE o.id = NEW.order_id;
  IF v_dp IS NOT NULL THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || jsonb_build_object('dp_colaborador_id', v_dp);
  END IF;
  RETURN NEW;
END;
$function$
