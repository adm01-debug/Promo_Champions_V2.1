CREATE OR REPLACE FUNCTION private.pedido_etapa_calcular(p_order_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH fato AS (
    -- o mesmo fato reenviado conta uma vez, pelo ultimo aviso
    SELECT DISTINCT ON (f.etapa, f.order_item_id, COALESCE(f.referencia, f.id::text))
           f.etapa, f.order_item_id, f.quantidade
      FROM public.pedido_fato f
     WHERE f.order_id = p_order_id AND f.etapa IS NOT NULL
     ORDER BY f.etapa, f.order_item_id, COALESCE(f.referencia, f.id::text), f.ocorrido_em DESC, f.id DESC
  ), por_item AS (
    SELECT i.id, f.etapa, sum(COALESCE(f.quantidade, i.quantity)) AS qtd, i.quantity
      FROM public.order_items i
      JOIN fato f ON f.order_item_id = i.id OR f.order_item_id IS NULL
     WHERE i.order_id = p_order_id AND NOT i.eh_frete
     GROUP BY i.id, f.etapa, i.quantity
  ), do_item AS (
    SELECT i.id, max(private.pedido_etapa_ordem(p.etapa)) AS ordem
      FROM public.order_items i
      LEFT JOIN por_item p ON p.id = i.id
       AND p.qtd >= p.quantity * CASE WHEN p.etapa IN ('despachado', 'entregue') THEN 1 ELSE 0.9 END
     WHERE i.order_id = p_order_id AND NOT i.eh_frete
     GROUP BY i.id
  )
  SELECT (ARRAY['arte_fechada', 'compra_emitida', 'material_aprovado', 'gravado', 'manuseado',
                'pronto_para_faturar', 'faturado', 'despachado', 'entregue'])[min(COALESCE(ordem, 0))]
    FROM do_item
$function$
