CREATE OR REPLACE FUNCTION public.fn_marcar_dados_de_teste_existentes()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  UPDATE public.clients
     SET eh_teste = true
   WHERE eh_teste = false
     AND (email ILIKE '%@empresademo%'
       OR email ILIKE '%@test.com'
       OR email ILIKE '%@probe.test');

  -- Pedido pende do cliente quando tem client_id, e do e-mail no metadata
  -- quando veio de integracao externa sem cadastro.
  UPDATE public.orders o
     SET eh_teste = true
   WHERE o.eh_teste = false
     AND (
       EXISTS (SELECT 1 FROM public.clients c
                WHERE c.id = o.client_id AND c.eh_teste)
       OR o.metadata->>'client_email' ILIKE '%empresademo%'
       OR o.metadata->>'client_email' ILIKE '%@test.com'
       OR o.metadata->>'client_email' ILIKE '%@probe.test'
       OR o.order_number ILIKE 'TESTE-%'
     );

  UPDATE public.quotes q
     SET eh_teste = true
   WHERE q.eh_teste = false
     AND q.client_id IN (SELECT id FROM public.clients WHERE eh_teste);
END;
$function$
