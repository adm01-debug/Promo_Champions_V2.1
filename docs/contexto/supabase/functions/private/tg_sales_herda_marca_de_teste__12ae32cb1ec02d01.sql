CREATE OR REPLACE FUNCTION private.tg_sales_herda_marca_de_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro; a posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, COALESCE(OLD.closer_id, OLD.salesperson_id), OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste
    OR private.orcamento_e_de_teste(NEW.client_id, COALESCE(NEW.closer_id, NEW.salesperson_id), NEW.client_name);
  RETURN NEW;
END;
$function$
