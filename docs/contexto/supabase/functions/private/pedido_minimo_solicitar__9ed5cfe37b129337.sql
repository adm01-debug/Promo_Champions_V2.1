CREATE OR REPLACE FUNCTION private.pedido_minimo_solicitar(p_quote_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  BEGIN
    INSERT INTO public.comercial_excecao (tipo, referencia_id, motivo, solicitado_por)
    SELECT 'pedido_minimo', q.id,
           'Pedido automático: abaixo do mínimo e o vendedor ainda não informou o motivo.',
           COALESCE(auth.uid(), s.auth_user_id)
      FROM public.quotes q
      LEFT JOIN public.salespeople s ON s.id = q.created_by
     WHERE q.id = p_quote_id
       AND NOT EXISTS (SELECT 1 FROM public.comercial_excecao e
                        WHERE e.tipo = 'pedido_minimo' AND e.referencia_id = q.id
                          AND COALESCE(e.decisao, 'pendente') = 'pendente');
  EXCEPTION WHEN unique_violation OR check_violation OR no_data_found THEN
    -- Sem valor fechado, ja confirmado ou pedido ao mesmo tempo: nunca derruba quem chamou.
    RAISE WARNING 'pedido_minimo_solicitar(%): %', p_quote_id, SQLERRM;
  END;
  RETURN EXISTS (SELECT 1 FROM public.comercial_excecao e
                  WHERE e.tipo = 'pedido_minimo' AND e.referencia_id = p_quote_id
                    AND COALESCE(e.decisao, 'pendente') = 'pendente');
END;
$function$
