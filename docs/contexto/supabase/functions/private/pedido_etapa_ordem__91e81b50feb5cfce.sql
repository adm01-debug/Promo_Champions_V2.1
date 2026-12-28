CREATE OR REPLACE FUNCTION private.pedido_etapa_ordem(p_etapa text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT array_position(ARRAY['arte_fechada', 'compra_emitida', 'material_aprovado', 'gravado', 'manuseado',
                              'pronto_para_faturar', 'faturado', 'despachado', 'entregue'], p_etapa)
$function$
