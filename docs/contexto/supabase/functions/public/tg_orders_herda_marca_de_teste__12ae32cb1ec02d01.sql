CREATE OR REPLACE FUNCTION public.tg_orders_herda_marca_de_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  q public.quotes%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.eh_teste THEN
    SELECT * INTO q FROM public.quotes WHERE id = OLD.quote_id;
    IF COALESCE(q.eh_teste, false)
       OR private.orcamento_e_de_teste(OLD.client_id, OLD.salesperson_id, COALESCE(q.client_name, OLD.metadata->>'client_name')) THEN
      NEW.eh_teste := false;
    END IF;
  END IF;
  SELECT * INTO q FROM public.quotes WHERE id = NEW.quote_id;
  NEW.eh_teste := NEW.eh_teste OR COALESCE(q.eh_teste, false)
    OR private.orcamento_e_de_teste(NEW.client_id, NEW.salesperson_id, COALESCE(q.client_name, NEW.metadata->>'client_name'));
  RETURN NEW;
END;
$function$
