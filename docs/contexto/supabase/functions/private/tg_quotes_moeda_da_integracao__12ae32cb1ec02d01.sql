CREATE OR REPLACE FUNCTION private.tg_quotes_moeda_da_integracao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND (NEW.currency, NEW.exchange_rate) IS NOT DISTINCT FROM (OLD.currency, OLD.exchange_rate) THEN
    RETURN NEW;
  END IF;
  NEW.currency := COALESCE(NEW.currency, 'BRL');
  NEW.exchange_rate := COALESCE(NEW.exchange_rate, 1);
  IF NEW.currency <> 'BRL' OR NEW.exchange_rate <> 1 THEN
    RAISE EXCEPTION '[MOEDA_DA_INTEGRACAO] O orcamento e feito em reais. Outra moeda so chega pela integracao.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
