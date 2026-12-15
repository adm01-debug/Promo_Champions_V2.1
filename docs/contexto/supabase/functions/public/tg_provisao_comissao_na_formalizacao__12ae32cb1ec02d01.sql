CREATE OR REPLACE FUNCTION public.tg_provisao_comissao_na_formalizacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
        RETURN NEW;
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;
    PERFORM private.fn_provisiona_comissao_do_pedido(NEW.id);
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Comissão não vale derrubar o pedido; o motivo fica no log.
    RAISE WARNING 'provisao de comissao falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$function$
