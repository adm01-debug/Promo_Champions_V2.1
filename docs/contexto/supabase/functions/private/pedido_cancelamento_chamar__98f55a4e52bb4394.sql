CREATE OR REPLACE FUNCTION private.pedido_cancelamento_chamar(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c        private.pedido_cancelamento%ROWTYPE;
  v_quem   uuid[];
  v_titulo text;
  v_falta  text;
BEGIN
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id;
  IF c.material_comprado <> 'nao' THEN
    v_titulo := CASE c.material_comprado WHEN 'sim' THEN 'Cancelamento com material comprado: a direcao decide'
                                         ELSE 'Cancelamento sem resposta de Compras: a direcao decide' END;
    v_falta := 'cadastre alguem da direcao que nao seja quem pediu';
    SELECT array_agg(u.id) INTO v_quem
      FROM private.pedido_direcao d JOIN auth.users u ON lower(u.email) = d.email AND u.email_confirmed_at IS NOT NULL
     WHERE u.id IS DISTINCT FROM c.solicitado_por;
  ELSE
    v_titulo := 'Cancelamento de pedido aguardando sua decisao';
    v_falta := 'nao ha gestor comercial alem de quem pediu';
    SELECT array_agg(r.user_id) INTO v_quem FROM public.user_roles r
     WHERE r.role::text IN ('admin', 'manager', 'coordenador_comercial') AND r.user_id IS DISTINCT FROM c.solicitado_por;
  END IF;
  IF v_quem IS NULL THEN
    v_titulo := 'Cancelamento de pedido parado: falta quem decida';
    SELECT array_agg(r.user_id) INTO v_quem FROM public.user_roles r WHERE r.role::text = 'admin';
  ELSE
    v_falta := c.motivo;
  END IF;
  PERFORM private.pedido_cancelamento_avisar(v_quem, c.order_id, v_titulo, v_falta);
END;
$function$
