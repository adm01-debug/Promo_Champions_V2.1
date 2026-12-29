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
$function$
