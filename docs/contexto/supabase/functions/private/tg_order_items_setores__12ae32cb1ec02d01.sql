CREATE OR REPLACE FUNCTION private.tg_order_items_setores()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cand jsonb := public.fn_itens_do_orcamento_para_item(
    NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.gifts_item_id);
  s jsonb;
BEGIN
  -- Produto e frete vem do orcamento, nao de quem esta logado.
  IF auth.uid() IS NOT NULL THEN
    NEW.gifts_produto_id := NULL;
    NEW.gifts_variante_id := NULL;
    NEW.eh_frete := false;
  END IF;
  IF COALESCE(jsonb_array_length(v_cand), 0) <> 1 THEN
    RETURN NEW;
  END IF;
  s := v_cand->0;
  NEW.gifts_produto_id := COALESCE(NEW.gifts_produto_id, NULLIF(btrim(s->>'gifts_produto_id'), ''));
  NEW.gifts_variante_id := COALESCE(NEW.gifts_variante_id, NULLIF(btrim(s->>'gifts_variante_id'), ''));
  NEW.tamanho := COALESCE(NEW.tamanho, NULLIF(btrim(s->>'tamanho'), ''));
  NEW.ncm := COALESCE(NEW.ncm, NULLIF(regexp_replace(COALESCE(s->>'ncm', ''), '[^0-9]', '', 'g'), ''));
  NEW.fornecimento := COALESCE(NEW.fornecimento,
    CASE WHEN s->>'fornecimento' IN ('liso', 'fabricado') THEN s->>'fornecimento' END);
  NEW.eh_frete := NEW.eh_frete OR COALESCE(s->>'gifts_tipo', '') = 'frete';
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dados do item % nao copiados do orcamento: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
