CREATE OR REPLACE FUNCTION public.fn_auto_map_inbound_seller()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_salesperson_id UUID;
  v_seller_id TEXT;
  v_seller_email TEXT;
BEGIN
  v_seller_id := NULLIF(trim(BOTH FROM COALESCE(NEW.raw_payload->>'seller_id', '')), '');
  v_seller_email := NULLIF(lower(trim(E'\t\n\r ' FROM COALESCE(NEW.seller_email, NEW.raw_payload->>'seller_email', ''))), '');

  IF v_seller_id IS NULL AND v_seller_email IS NULL THEN
    RETURN NEW;
  END IF;

  IF v_seller_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.external_seller_map
    WHERE external_source = NEW.source
      AND external_id = v_seller_id
  ) THEN
    RETURN NEW;
  END IF;

  IF v_seller_email IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.external_seller_map
    WHERE external_source = NEW.source
      AND lower(trim(E'\t\n\r ' FROM external_email)) = v_seller_email
  ) THEN
    RETURN NEW;
  END IF;

  IF v_seller_email IS NOT NULL THEN
    SELECT id INTO v_salesperson_id
    FROM public.salespeople
    WHERE lower(trim(E'\t\n\r ' FROM email)) = v_seller_email
      AND is_active = true
    LIMIT 1;
  END IF;

  IF v_salesperson_id IS NOT NULL THEN
    INSERT INTO public.external_seller_map (
      external_id, external_source, salesperson_id, external_email
    )
    VALUES (
      COALESCE(v_seller_id, v_seller_email),
      NEW.source,
      v_salesperson_id,
      v_seller_email
    )
    ON CONFLICT (external_id, external_source) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$
