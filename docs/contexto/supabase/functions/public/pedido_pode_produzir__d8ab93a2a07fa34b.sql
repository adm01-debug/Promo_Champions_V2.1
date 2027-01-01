CREATE OR REPLACE FUNCTION public.pedido_pode_produzir(p_pedido_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
  select case when private.trava_de_producao_ligada()
              then private.pedido_pode_produzir(o)
         end
  from public.orders o
  where o.id = p_pedido_id;
$function$
