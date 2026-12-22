CREATE OR REPLACE FUNCTION public.tg_estorno_comissao_no_cancelamento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_c     public.commissions%ROWTYPE;
    v_total integer := 0;
BEGIN
    IF TG_TABLE_NAME = 'orders' THEN
        IF NEW.status <> 'cancelled' OR OLD.status = 'cancelled' THEN
            RETURN NEW;
        END IF;
    ELSE
        IF NOT (
            (NEW.status IN ('cancelled', 'lost') OR NEW.deal_status::text IN ('lost', 'cancelled'))
            AND NOT (OLD.status IN ('cancelled', 'lost') OR OLD.deal_status::text IN ('lost', 'cancelled'))
        ) THEN
            RETURN NEW;
        END IF;
    END IF;

    FOR v_c IN
        SELECT * FROM public.commissions
         WHERE (TG_TABLE_NAME = 'orders' AND pedido_id = NEW.id)
            OR (TG_TABLE_NAME = 'sales' AND sale_id = NEW.id)
    LOOP
        IF v_c.status IN ('pending', 'approved') THEN
            UPDATE public.commissions
               SET status = 'cancelled',
                   payment_notes = COALESCE(payment_notes || ' | ', '')
                       || 'Estorno automatico: '
                       || CASE WHEN TG_TABLE_NAME = 'orders' THEN 'pedido cancelado' ELSE 'venda cancelada' END
                       || ' em ' || to_char(now(), 'DD/MM/YYYY HH24:MI')
             WHERE id = v_c.id;
            v_total := v_total + 1;
        ELSIF v_c.status = 'paid' THEN
            -- Dinheiro já saiu: não se mexe sozinho.
            PERFORM private.fn_notifica_admins(
                'comissao_paga_com_pedido_cancelado',
                'Comissão já paga com pedido cancelado',
                'A comissão de R$ ' || to_char(v_c.commission_amount, 'FM999G999G990D00')
                    || ' já foi paga e o '
                    || CASE WHEN TG_TABLE_NAME = 'orders' THEN 'pedido' ELSE 'negócio' END
                    || ' foi cancelado. Avalie o estorno manual.',
                '/admin/comissoes',
                jsonb_build_object('comissao_id', v_c.id, 'sale_id', v_c.sale_id, 'pedido_id', v_c.pedido_id)
            );
        END IF;
    END LOOP;

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'estorno de comissao falhou: % (%)', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$function$
