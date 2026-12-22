CREATE OR REPLACE FUNCTION public.mirror_activity_to_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_account_id uuid;
BEGIN
  -- Atividade já nascida apagada não conta como engajamento.
  IF NEW.deleted_at IS NOT NULL OR NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT s.account_id INTO v_account_id
  FROM public.sales s
  WHERE s.id = NEW.sale_id;

  IF v_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.account_activities (
    account_id,
    salesperson_id,
    activity_type,
    title,
    description,
    occurred_at,
    metadata
  ) VALUES (
    v_account_id,
    NEW.salesperson_id,
    NEW.activity_type::text,
    CASE NEW.activity_type::text
      WHEN 'call' THEN 'Ligação registrada'
      WHEN 'email' THEN 'E-mail registrado'
      WHEN 'meeting' THEN 'Reunião registrada'
      WHEN 'linkedin' THEN 'Contato no LinkedIn'
      WHEN 'whatsapp' THEN 'Contato no WhatsApp'
      WHEN 'note' THEN 'Anotação registrada'
      ELSE 'Atividade registrada'
    END,
    NEW.notes,
    NEW.created_at,
    jsonb_build_object(
      'source', 'activities',
      'activity_id', NEW.id,
      'sale_id', NEW.sale_id,
      'client_id', NEW.client_id,
      'outcome', NEW.outcome::text
    )
  );

  RETURN NEW;
END;
$function$
