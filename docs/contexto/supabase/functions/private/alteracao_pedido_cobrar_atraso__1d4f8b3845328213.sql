CREATE OR REPLACE FUNCTION private.alteracao_pedido_cobrar_atraso(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  r     record;
  v_n   integer := 0;
  v_falta text;
BEGIN
  FOR r IN
    SELECT a.id, a.order_id, a.solicitado_por
      FROM public.alteracao_pedido a
     WHERE a.status = 'em_aprovacao' AND a.cobrada_em IS NULL AND a.prazo_em < p_agora
     ORDER BY a.prazo_em
       FOR UPDATE SKIP LOCKED
  LOOP
    SELECT string_agg(CASE x.area WHEN 'arte_final' THEN 'arte-final' ELSE x.area END, ', ')
      INTO v_falta
      FROM unnest(ARRAY['comercial', 'compras', 'financeiro', 'arte_final']) AS x(area)
     WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                        WHERE d.alteracao_id = r.id AND d.area = x.area);

    PERFORM private.alteracao_pedido_avisar(
      ARRAY(
        SELECT p.user_id FROM public.alteracao_pedido_aprovador p
         WHERE p.ativo
           AND p.user_id IS DISTINCT FROM r.solicitado_por
           AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                            WHERE d.alteracao_id = r.id
                              AND (d.area = p.area OR d.aprovador = p.user_id))
        UNION
        SELECT u.user_id FROM public.user_roles u
         WHERE u.role::text = 'admin'
            OR (u.role::text = 'coordenador_comercial'
                AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                 WHERE d.alteracao_id = r.id AND d.area = 'comercial'))
      ),
      r.order_id, 'Alteracao de pedido fora do prazo', 'falta decidir: ' || v_falta);

    UPDATE public.alteracao_pedido SET cobrada_em = p_agora WHERE id = r.id;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$function$
