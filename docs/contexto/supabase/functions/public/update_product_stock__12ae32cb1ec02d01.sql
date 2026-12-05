CREATE OR REPLACE FUNCTION public.update_product_stock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Debito/estorno de estoque e responsabilidade unica de
    -- manage_stock_on_sale() + handle_stock_management(). As tres funcoes
    -- debitavam o mesmo produto; esta fica vazia para nao contar 3 vezes.
    RETURN NEW;
END;
$function$
