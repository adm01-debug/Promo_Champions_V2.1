CREATE OR REPLACE FUNCTION private.pedido_minimo_avisar(p_menos uuid, p_titulo text, p_texto text, p_url text, p_rotulo text, p_metadata jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  INSERT INTO public.notifications
    (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT r.user_id, 'excecao_pedido_minimo', p_titulo, p_texto,
         'approval', 'high', p_url, p_rotulo, p_metadata
    FROM public.user_roles r
   WHERE r.user_id IS DISTINCT FROM p_menos
     AND (r.role::text IN ('coordenador_comercial', 'coordenador_financeiro')
          OR (r.role::text IN ('admin', 'manager')
              AND NOT EXISTS (SELECT 1 FROM public.user_roles c
                               WHERE c.role::text IN ('coordenador_comercial', 'coordenador_financeiro')
                                 AND c.user_id IS DISTINCT FROM p_menos)))
$function$
