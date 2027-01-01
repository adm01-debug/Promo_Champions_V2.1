CREATE OR REPLACE FUNCTION public.handle_stock_management()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('completed', 'won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('completed', 'won', 'closed')) THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'UPDATE'
          AND OLD.status IN ('completed', 'won', 'closed')
          AND NEW.status NOT IN ('completed', 'won', 'closed')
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
        -- So quando a unidade voltou de fato: a funcao roda com a RLS de quem
        -- editou e vendedor nao atualiza products (0 linhas, sem erro). Limpar a
        -- marca nesse caso faria a reabertura baixar uma segunda unidade.
        IF FOUND THEN
            UPDATE public.sales SET stock_reduced = FALSE WHERE id = NEW.id;
        END IF;
    END IF;
    RETURN NEW;
END;
$function$
