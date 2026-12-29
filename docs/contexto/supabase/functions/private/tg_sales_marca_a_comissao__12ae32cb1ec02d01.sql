CREATE OR REPLACE FUNCTION private.tg_sales_marca_a_comissao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  UPDATE public.commissions c
     SET eh_teste = NEW.eh_teste
                    OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = c.salesperson_id AND s.eh_teste)
   WHERE c.sale_id = NEW.id;
  RETURN NULL;
END;
$function$
