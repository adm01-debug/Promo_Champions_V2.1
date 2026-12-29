CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_clientes()
 RETURNS TABLE(client_id uuid, nome text, empresa text, email text, cnpj text, criado_em timestamp with time zone, orcamentos bigint, pedidos bigint, vendas bigint, comissoes bigint, valor_comissoes numeric, vendas_sem_comissao bigint, continuam_de_teste bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê os clientes de teste.' USING ERRCODE = '42501';
  END IF;
  -- "fica": sem contar o cliente, o registro ainda e de teste pela conta ou pelo prefixo.
  RETURN QUERY
  WITH q AS (
    SELECT x.client_id AS cid, private.orcamento_e_de_teste(NULL, x.created_by, x.client_name) AS fica
      FROM public.quotes x JOIN public.clients c ON c.id = x.client_id AND c.eh_teste
     WHERE x.eh_teste
  ), o AS (
    SELECT c.id AS cid,
           private.orcamento_e_de_teste(NULL, x.salesperson_id, COALESCE(k.client_name, x.metadata->>'client_name'))
             OR COALESCE(private.orcamento_e_de_teste(NULL, k.created_by, k.client_name), false) AS fica
      FROM public.orders x LEFT JOIN public.quotes k ON k.id = x.quote_id
      JOIN public.clients c ON c.id = COALESCE(x.client_id, k.client_id) AND c.eh_teste
     WHERE x.eh_teste
  ), s AS (
    SELECT x.id, c.id AS cid,
           private.orcamento_e_de_teste(NULL, COALESCE(x.closer_id, x.salesperson_id), x.client_name) AS fica,
           (x.status IN ('completed', 'won') OR x.deal_status = 'completed') AND COALESCE(x.closer_id, x.salesperson_id) IS NOT NULL AS ganha
      FROM public.sales x JOIN public.clients c ON c.eh_teste
       AND c.id = COALESCE(x.client_id, (SELECT k.client_id FROM public.quotes k WHERE k.sale_id = x.id AND k.client_id IS NOT NULL LIMIT 1))
     WHERE x.eh_teste
  ), m AS (
    SELECT s.cid, count(*) AS n, sum(k.commission_amount) AS valor
      FROM s JOIN public.commissions k ON k.sale_id = s.id AND k.eh_teste AND k.status = 'pending'
     WHERE NOT s.fica AND NOT EXISTS (SELECT 1 FROM public.salespeople v WHERE v.id = k.salesperson_id AND v.eh_teste)
     GROUP BY s.cid
  )
  SELECT c.id, c.name, c.company, c.email, c.cnpj, c.created_at,
         (SELECT count(*) FROM q WHERE q.cid = c.id AND NOT q.fica),
         (SELECT count(*) FROM o WHERE o.cid = c.id AND NOT o.fica),
         (SELECT count(*) FROM s WHERE s.cid = c.id AND NOT s.fica),
         COALESCE(m.n, 0), COALESCE(m.valor, 0),
         (SELECT count(*) FROM s WHERE s.cid = c.id AND NOT s.fica AND s.ganha
             AND NOT EXISTS (SELECT 1 FROM public.commissions k WHERE k.sale_id = s.id)),
         (SELECT count(*) FROM q WHERE q.cid = c.id AND q.fica)
           + (SELECT count(*) FROM o WHERE o.cid = c.id AND o.fica)
           + (SELECT count(*) FROM s WHERE s.cid = c.id AND s.fica)
    FROM public.clients c LEFT JOIN m ON m.cid = c.id
   WHERE c.eh_teste AND c.deleted_at IS NULL
   ORDER BY COALESCE(m.valor, 0) DESC, c.name;
END;
$function$
