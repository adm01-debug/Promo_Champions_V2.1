CREATE OR REPLACE FUNCTION private.tg_commissions_de_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF private.venda_e_de_teste(NEW.sale_id)
       OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = NEW.salesperson_id AND s.eh_teste) THEN
      RETURN NULL;
    END IF;
    NEW.eh_teste := false;
    RETURN NEW;
  END IF;

  -- So a venda muda a marca (gatilho dela, um nivel abaixo).
  IF auth.uid() IS NOT NULL AND pg_trigger_depth() = 1 THEN
    NEW.eh_teste := OLD.eh_teste;
  END IF;
  IF NEW.eh_teste AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved', 'paid') THEN
    RAISE EXCEPTION 'Comissão de teste não é aprovada nem paga.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
