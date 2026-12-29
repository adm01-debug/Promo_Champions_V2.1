CREATE OR REPLACE FUNCTION public.tg_publica_pedido_formalizado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- So a ENTRADA no estado formalizado; andar de confirmed para shipped nao repete.
  IF TG_OP = 'UPDATE' AND OLD.status IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN NULL;
  END IF;
  PERFORM private.quem_grava_conferir(NEW.id);
  PERFORM private.pedido_formalizado_publicar(NEW.id);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- O barramento nunca derruba a venda (mesma decisao de tg_sales_outbox_from_order).
  RAISE WARNING 'barramento: pedido.formalizado falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$function$
