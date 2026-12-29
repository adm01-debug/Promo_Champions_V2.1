CREATE OR REPLACE FUNCTION public.auto_create_sale_followup()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NEW.deal_status IS DISTINCT FROM 'completed'::public.deal_status
     OR OLD.deal_status IS NOT DISTINCT FROM 'completed'::public.deal_status
     OR NEW.salesperson_id IS NULL OR NEW.eh_teste
     OR EXISTS (SELECT 1 FROM public.agenda_events a WHERE a.sale_id = NEW.id AND a.event_type = 'follow_up' AND a.status = 'pending') THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.agenda_events (title, description, event_type, status, priority, scheduled_at, client_id, sale_id, salesperson_id)
  VALUES ('Follow-up Pós-Venda: ' || COALESCE(NULLIF(btrim(NEW.product_name), ''), NEW.client_name, 'venda'),
          'Verificar satisfação do cliente com a compra de ' || COALESCE(NULLIF(btrim(NEW.product_name), ''), 'produtos'),
          'follow_up', 'pending', 'medium', now() + interval '7 days', NEW.client_id, NEW.id, NEW.salesperson_id);
  RETURN NEW;
END;
$function$
