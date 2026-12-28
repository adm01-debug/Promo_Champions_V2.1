-- types-drift: pre-migration
-- O aviso de comissao ao administrador passa a sair, e uma comissao ja paga nao impede mais o estorno das outras.
--
-- Causa: private.fn_notifica_admins gravava a categoria 'financeiro', que notifications nao aceita. O erro caia no
-- tratamento geral de tg_estorno_comissao_no_cancelamento e desfazia tudo o que ela tinha feito: com uma comissao
-- ja paga na venda, as outras continuavam pendentes e ninguem era avisado.
--
-- 1. O aviso usa a categoria 'sales', a das outras mensagens de venda e pedido.
-- 2. Cancelar o pedido e a venda dele chama o aviso duas vezes na mesma transacao: sai um so.
-- Vale tambem para o aviso de comissao parada sem compra nem nota (private.fn_alerta_comissao_sem_compra), que
-- repete no maximo a cada 7 dias por comissao.
--
-- Nenhuma comissao que ja existe muda.
--
-- Rollback: recriar private.fn_notifica_admins de 20261230230000.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- Igual a de 20261230230000, com a categoria aceita e sem repetir o mesmo aviso na mesma transacao.
CREATE OR REPLACE FUNCTION private.fn_notifica_admins(p_tipo text, p_titulo text, p_mensagem text, p_url text, p_metadata jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_n integer := 0;
BEGIN
    INSERT INTO public.notifications (
        user_id, type, category, priority, title, message, icon, action_url, action_label, metadata
    )
    SELECT ur.user_id, p_tipo, 'sales', 'high', p_titulo, p_mensagem,
           'AlertTriangle', p_url, 'Ver comissões', COALESCE(p_metadata, '{}'::jsonb)
      FROM public.user_roles ur
     WHERE ur.role = 'admin'
       -- cancelar o pedido e a venda dele chama duas vezes, na mesma transacao
       AND NOT EXISTS (SELECT 1 FROM public.notifications n
                        WHERE n.user_id = ur.user_id AND n.type = p_tipo AND n.created_at >= now() AND n.metadata = COALESCE(p_metadata, '{}'::jsonb));
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN v_n;
END;
$function$;

REVOKE ALL ON FUNCTION private.fn_notifica_admins(text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.fn_notifica_admins(text, text, text, text, jsonb) TO service_role;

COMMIT;
