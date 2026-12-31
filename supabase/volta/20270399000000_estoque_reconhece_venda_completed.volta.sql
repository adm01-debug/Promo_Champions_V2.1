-- Desfaz a 20270399000000 (estoque reconhece venda 'completed').
-- Devolve as 2 funcoes ao corpo da 20261221001000. Nao mexe em dado: venda ja
-- baixada como 'completed' continua com stock_reduced = true e o estoque dela
-- precisa ser conferido a mao.

CREATE OR REPLACE FUNCTION public.handle_stock_management()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'UPDATE'
          AND OLD.status IN ('won', 'closed')
          AND NEW.status NOT IN ('won', 'closed')
          AND COALESCE(OLD.stock_reduced, false)
          AND OLD.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = COALESCE(stock_quantity, 0) + 1,
            sales_count = GREATEST(0, COALESCE(sales_count, 0) - 1),
            updated_at = now()
        WHERE id = OLD.product_id;

        -- Libera a marca para que uma eventual reabertura da venda volte a
        -- debitar. Este trigger e AFTER e uma atribuicao em NEW nao persiste,
        -- entao a coluna e gravada pelo proprio UPDATE.
        UPDATE public.sales SET stock_reduced = FALSE WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.manage_stock_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;

        NEW.stock_reduced := TRUE;
    END IF;
    RETURN NEW;
END;
$function$;
