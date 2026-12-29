CREATE OR REPLACE FUNCTION public.tg_quotes_herda_marca_de_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.marca_de_teste_em_correcao() THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro: passou para vendedor e cliente de verdade, sai.
  -- Marca posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, OLD.created_by, OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste OR private.orcamento_e_de_teste(NEW.client_id, NEW.created_by, NEW.client_name);
  RETURN NEW;
END;
$function$
