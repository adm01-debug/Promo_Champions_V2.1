CREATE OR REPLACE FUNCTION public.pedido_cancelamento_listar(p_order_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, order_id uuid, numero text, motivo text, mensagem_cliente text, solicitado_por text, solicitado_em timestamp with time zone, material_comprado text, direto boolean, status text, decidido_por text, decidido_em timestamp with time zone, observacao text, destino_do_sinal text, posso_decidir boolean, posso_desistir boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_gestao  boolean;
  v_direcao boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  v_gestao := public.pode_aprovar_comercial();
  v_direcao := private.e_da_direcao(v_uid);
  RETURN QUERY
  SELECT c.id, c.order_id, o.order_number, c.motivo, c.mensagem_cliente, private.nome_da_conta(c.solicitado_por), c.solicitado_em,
         c.material_comprado, c.direto, c.status, private.nome_da_conta(c.decidido_por), c.decidido_em, c.observacao,
         c.destino_do_sinal,
         c.status = 'aguardando_decisao' AND c.solicitado_por IS DISTINCT FROM v_uid
           AND CASE c.material_comprado WHEN 'nao' THEN v_gestao ELSE v_direcao END,
         c.status = 'aguardando_decisao' AND (COALESCE(c.solicitado_por = v_uid, false) OR v_gestao)
    FROM private.pedido_cancelamento c
    JOIN public.orders o ON o.id = c.order_id
   WHERE (v_gestao OR v_direcao OR private.pedido_cancelamento_ve(o.salesperson_id))
     AND (c.order_id = p_order_id
          OR (p_order_id IS NULL AND NOT o.eh_teste AND c.status = 'aguardando_decisao'))
   ORDER BY c.solicitado_em DESC
   LIMIT 200;
END;
$function$
