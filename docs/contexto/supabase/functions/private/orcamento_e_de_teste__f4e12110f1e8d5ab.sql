CREATE OR REPLACE FUNCTION private.orcamento_e_de_teste(p_client_id uuid, p_vendedor uuid, p_client_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- O prefixo so vale sem vendedor: quem vende nao tira o proprio pedido das filas pelo nome do cliente.
  SELECT (p_vendedor IS NULL AND COALESCE(p_client_name ILIKE 'E2E %', false))
      OR EXISTS (SELECT 1 FROM public.clients c WHERE c.id = p_client_id AND c.eh_teste)
      OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor AND s.eh_teste)
$function$
