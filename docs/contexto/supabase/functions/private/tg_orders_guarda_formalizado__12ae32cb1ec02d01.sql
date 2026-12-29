CREATE OR REPLACE FUNCTION private.tg_orders_guarda_formalizado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR current_setting('champions.alteracao_pedido', true) = OLD.id::text THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    RAISE EXCEPTION '[CANCELA_COM_REGISTRO] Pedido só é cancelado pelo pedido de cancelamento, com motivo e registro.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'pending'
     OR NEW.total IS DISTINCT FROM OLD.total
     OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
     OR NEW.shipping IS DISTINCT FROM OLD.shipping
     OR NEW.quote_id IS DISTINCT FROM OLD.quote_id
     -- o primeiro prazo e registro, nao alteracao
     OR (OLD.prazo_prometido IS NOT NULL AND NEW.prazo_prometido IS DISTINCT FROM OLD.prazo_prometido) THEN
    RAISE EXCEPTION '[PEDIDO_FORMALIZADO] Pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
