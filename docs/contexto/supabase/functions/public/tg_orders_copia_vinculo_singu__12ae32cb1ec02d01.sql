CREATE OR REPLACE FUNCTION public.tg_orders_copia_vinculo_singu()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_orc jsonb;
BEGIN
  IF NEW.quote_id IS NULL
     OR (NEW.singu_empresa_id IS NOT NULL AND NEW.singu_contato_id IS NOT NULL) THEN
    RETURN NEW;
  END IF;
  SELECT to_jsonb(q) INTO v_orc FROM public.quotes q WHERE q.id = NEW.quote_id;
  IF v_orc IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.singu_empresa_id := coalesce(NEW.singu_empresa_id, nullif(btrim(v_orc->>'singu_empresa_id'), ''));
  NEW.singu_contato_id := coalesce(NEW.singu_contato_id, nullif(btrim(v_orc->>'singu_contato_id'), ''));
  IF NEW.singu_empresa_id IS NOT NULL AND NEW.client_id IS NOT NULL THEN
    UPDATE public.clients c SET singu_empresa_id = NEW.singu_empresa_id
     WHERE c.id = NEW.client_id AND c.singu_empresa_id IS NULL;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'vínculo com o Singu não copiado para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
