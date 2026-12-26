CREATE OR REPLACE FUNCTION private.tg_order_items_guarda_formalizado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_order uuid := CASE WHEN TG_OP = 'INSERT' THEN NEW.order_id ELSE OLD.order_id END;
  v_mudou boolean := true;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_mudou := (NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.color_name, NEW.tecnica,
                NEW.local_aplicacao, NEW.quantidade_personalizada)
      IS DISTINCT FROM
               (OLD.order_id, OLD.product_name, OLD.quantity, OLD.unit_price, OLD.color_name, OLD.tecnica,
                OLD.local_aplicacao, OLD.quantidade_personalizada);
  ELSIF TG_OP = 'INSERT' THEN
    -- Itens que nascem junto com o pedido (conversao do orcamento) nao sao alteracao.
    v_mudou := EXISTS (SELECT 1 FROM public.order_items i
                        WHERE i.order_id = NEW.order_id AND i.created_at < transaction_timestamp());
  END IF;
  IF v_mudou
     AND auth.uid() IS NOT NULL
     AND current_setting('champions.alteracao_pedido', true) IS DISTINCT FROM v_order::text
     AND EXISTS (SELECT 1 FROM public.orders o
                  WHERE o.id = v_order AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')) THEN
    RAISE EXCEPTION '[PEDIDO_FORMALIZADO] Item de pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$
