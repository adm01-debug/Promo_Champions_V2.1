CREATE OR REPLACE FUNCTION private.pedido_retorno_avisar_gestao(p_evento_id uuid, p_tipo text, p_erro text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, metadata)
  SELECT DISTINCT r.user_id, 'pedido_etapa', 'Aviso de outro setor nao entrou no pedido',
         'Aviso ' || p_tipo || ': ' || left(p_erro, 300), 'system', 'high',
         jsonb_build_object('evento_id', p_evento_id, 'tipo', p_tipo)
    FROM public.user_roles r
   WHERE r.role::text IN ('admin', 'manager')
     AND NOT EXISTS (SELECT 1 FROM public.notifications n
                      WHERE n.user_id = r.user_id AND n.type = 'pedido_etapa'
                        AND n.metadata->>'evento_id' = p_evento_id::text)
$function$
