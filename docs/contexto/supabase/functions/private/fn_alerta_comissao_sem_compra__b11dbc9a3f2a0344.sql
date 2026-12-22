CREATE OR REPLACE FUNCTION private.fn_alerta_comissao_sem_compra(p_comissao_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_c      public.commissions%ROWTYPE;
    v_pedido public.orders%ROWTYPE;
BEGIN
    SELECT * INTO v_c FROM public.commissions WHERE id = p_comissao_id;
    IF v_c.id IS NULL THEN RETURN FALSE; END IF;
    IF v_c.alerta_financeiro_em IS NOT NULL AND v_c.alerta_financeiro_em > now() - interval '7 days' THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_pedido FROM public.orders WHERE id = v_c.pedido_id;

    PERFORM private.fn_notifica_admins(
        'comissao_sem_compra_ou_nf',
        'Comissão parada: pedido sem compra nem NF',
        'A comissão de R$ ' || to_char(v_c.commission_amount, 'FM999G999G990D00')
            || ' (pedido ' || COALESCE(v_pedido.order_number, v_c.pedido_id::text) || ')'
            || ' completou 15 dias sem compra nem nota fiscal. Ela continua PROVISÓRIA'
            || ' até o Financeiro liberar ou cancelar o pedido.',
        '/admin/comissoes',
        jsonb_build_object('comissao_id', v_c.id, 'pedido_id', v_c.pedido_id, 'sale_id', v_c.sale_id)
    );

    UPDATE public.commissions SET alerta_financeiro_em = now() WHERE id = v_c.id;
    RETURN TRUE;
END;
$function$
