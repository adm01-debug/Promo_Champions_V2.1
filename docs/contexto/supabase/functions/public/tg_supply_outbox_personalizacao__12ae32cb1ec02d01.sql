CREATE OR REPLACE FUNCTION public.tg_supply_outbox_personalizacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_item public.order_items%ROWTYPE;
  v_novo jsonb := '{}'::jsonb;
BEGIN
  IF NEW.order_item_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_item FROM public.order_items WHERE id = NEW.order_item_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(v_item.tecnica), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('tecnica', v_item.tecnica);
  END IF;
  IF NULLIF(btrim(v_item.color_name), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('cor', v_item.color_name);
  END IF;
  IF NULLIF(btrim(v_item.local_aplicacao), '') IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('local', v_item.local_aplicacao);
  END IF;
  IF v_item.quantidade_personalizada IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('quantidade_personalizada', v_item.quantidade_personalizada);
  END IF;
  IF v_item.gifts_item_id IS NOT NULL THEN
    v_novo := v_novo || jsonb_build_object('gifts_item_id', v_item.gifts_item_id);
  END IF;

  IF private.item_quem_grava(v_item) IN ('fornecedor', 'interna', 'nenhuma') THEN
    v_novo := v_novo || jsonb_build_object('gravacao_externa', private.item_quem_grava(v_item) = 'fornecedor');
  ELSIF private.item_quem_grava(v_item) = 'misto' THEN
    v_novo := v_novo || jsonb_build_object('gravacoes', (
      SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('tecnica', p->'technique_name', 'local', p->'location_name', 'gravacao_externa', p->'gravacao_externa')))
        FROM jsonb_array_elements(private.item_gravacoes(v_item)) p));
  END IF;

  IF v_novo <> '{}'::jsonb THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || v_novo;
  END IF;

  RETURN NEW;
END;
$function$
