CREATE OR REPLACE FUNCTION private.tg_order_items_quem_grava()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cand jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Na tela, so pela funcao que confere a compra e registra quem definiu.
    IF auth.uid() IS NOT NULL AND current_setting('champions.quem_grava', true) IS DISTINCT FROM OLD.id::text THEN
      NEW.gravacao_externa := OLD.gravacao_externa; NEW.gravacao_definida_por := OLD.gravacao_definida_por; NEW.gravacao_definida_em := OLD.gravacao_definida_em;
    END IF;
    RETURN NEW;
  END IF;
  NEW.gravacao_definida_por := NULL;
  NEW.gravacao_definida_em := NULL;
  IF NEW.gravacao_externa IS NOT NULL THEN
    RETURN NEW;
  END IF;
  v_cand := public.fn_itens_do_orcamento_para_item(NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
  IF jsonb_array_length(v_cand) = 1 AND jsonb_typeof(v_cand->0->'gravacao_externa') = 'boolean' THEN
    NEW.gravacao_externa := (v_cand->0->>'gravacao_externa')::boolean;
  ELSE
    NEW.gravacao_externa := CASE private.item_quem_grava(NEW) WHEN 'fornecedor' THEN true WHEN 'interna' THEN false END;
  END IF;
  RETURN NEW;
END;
$function$
