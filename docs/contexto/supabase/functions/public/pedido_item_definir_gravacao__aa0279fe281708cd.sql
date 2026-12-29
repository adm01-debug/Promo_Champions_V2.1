CREATE OR REPLACE FUNCTION public.pedido_item_definir_gravacao(p_item_id uuid, p_externa boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  i public.order_items%ROWTYPE;
  o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO i FROM public.order_items WHERE id = p_item_id AND NOT eh_frete;
  SELECT * INTO o FROM public.orders WHERE id = i.order_id FOR UPDATE;
  IF o.id IS NULL OR NOT private.pode_definir_quem_grava(o.salesperson_id) THEN
    RAISE EXCEPTION '[ITEM_NAO_ENCONTRADO] Item nao encontrado.' USING ERRCODE = 'PT404';
  ELSIF p_externa IS NULL THEN
    RAISE EXCEPTION '[ESCOLHA_QUEM_GRAVA] Diga se o fornecedor entrega gravado.' USING ERRCODE = '22023';
  ELSIF o.status NOT IN ('pending', 'confirmed', 'preparing') OR private.item_ja_comprado(o.id, i.id) THEN
    RAISE EXCEPTION '[JA_COMPRADO] O item ja foi comprado: quem grava nao muda mais aqui.' USING ERRCODE = 'check_violation';
  END IF;

  PERFORM set_config('champions.quem_grava', i.id::text, true);
  UPDATE public.order_items SET gravacao_externa = p_externa, gravacao_definida_por = auth.uid(), gravacao_definida_em = now()
   WHERE id = i.id AND gravacao_externa IS DISTINCT FROM p_externa;
  PERFORM set_config('champions.quem_grava', '', true);

  UPDATE public.supply_outbox f
     SET payload = (f.payload - 'gravacoes') || jsonb_build_object('gravacao_externa', p_externa), updated_at = now()
   WHERE f.order_item_id = i.id AND f.status = 'pending';
  -- O que ja saiu nao muda sozinho: a tela pede para avisar Compras.
  RETURN CASE WHEN EXISTS (SELECT 1 FROM public.supply_outbox f WHERE f.order_item_id = i.id AND f.status IN ('processing', 'delivered'))
              THEN 'avisar_compras' ELSE 'definido' END;
END;
$function$
