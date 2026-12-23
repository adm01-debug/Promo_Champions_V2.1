CREATE OR REPLACE FUNCTION public.tg_supply_outbox_vinculo_singu()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_empresa text;
  v_contato text;
BEGIN
  IF NEW.order_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_empresa_id', '')), '') IS NULL
     OR NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_contato_id', '')), '') IS NULL THEN
    SELECT NULLIF(btrim(o.singu_empresa_id), ''),
           NULLIF(btrim(o.singu_contato_id), '')
      INTO v_empresa, v_contato
      FROM public.orders o
     WHERE o.id = NEW.order_id;

    IF v_empresa IS NOT NULL
       AND NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_empresa_id', '')), '') IS NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb)
                     || jsonb_build_object('singu_empresa_id', v_empresa);
    END IF;

    IF v_contato IS NOT NULL
       AND NULLIF(btrim(COALESCE(NEW.payload ->> 'singu_contato_id', '')), '') IS NULL THEN
      NEW.payload := COALESCE(NEW.payload, '{}'::jsonb)
                     || jsonb_build_object('singu_contato_id', v_contato);
    END IF;
  END IF;

  RETURN NEW;
END;
$function$
