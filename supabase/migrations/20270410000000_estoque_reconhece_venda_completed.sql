-- ---------------------------------------------------------------------------
-- Estoque volta a reconhecer a venda 'completed'
-- ---------------------------------------------------------------------------
-- POR QUE
-- A 20261209020000 trocou o criterio de venda fechada das funcoes de estoque de
-- status = 'completed' para status IN ('won', 'closed') e a 20261221001000
-- manteve. 'completed' saiu, mas continua sendo venda ganha no resto do sistema
-- (sales.deal_status, merge_clients, badges). Efeito: venda marcada 'completed'
-- nao baixava estoque, e won -> completed devolvia a unidade de uma venda que
-- continua ganha.
--
-- O QUE MUDA
-- So a lista de status: ('won', 'closed') vira ('completed', 'won', 'closed') em
-- todos os predicados de entrada e de saida das duas funcoes. A trava contra
-- baixa dupla (OLD.status + sales.stock_reduced), o SECURITY DEFINER, o
-- search_path e os grants ficam como estavam (CREATE OR REPLACE preserva o ACL).
-- Sem backfill: nenhum dado e alterado.
--
-- Junto vai uma correcao na saida: handle_stock_management so libera
-- sales.stock_reduced quando o estorno atualizou o produto. Ela nao e SECURITY
-- DEFINER e a RLS de products so deixa admin/gerente atualizar: no cancelamento
-- feito por vendedor o estorno nao pegava linha, a marca era limpa e cada
-- reabertura baixava mais uma unidade (com 'completed' no predicado, isso
-- passaria a valer tambem para ele). Agora a unidade continua marcada como
-- fora do estoque; devolve-la no cancelamento do vendedor segue nao acontecendo.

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
$function$;

CREATE OR REPLACE FUNCTION public.manage_stock_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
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

        NEW.stock_reduced := TRUE;
    END IF;
    RETURN NEW;
END;
$function$;
