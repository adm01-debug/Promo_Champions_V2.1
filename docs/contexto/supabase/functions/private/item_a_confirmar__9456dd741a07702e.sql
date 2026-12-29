CREATE OR REPLACE FUNCTION private.item_a_confirmar(x jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT CASE
      WHEN x->>'gifts_tipo' = 'frete' THEN NULL
      WHEN COALESCE(NULLIF(btrim(x->>'valor_situacao'), ''), 'confirmado') <> 'confirmado'
        THEN COALESCE(NULLIF(btrim(x->>'a_confirmar_motivo'), ''), CASE WHEN v.valor > 0 THEN 'falta_confirmar' ELSE 'sem_valor' END)
      WHEN v.valor > 0 THEN NULL
      WHEN x->'cortesia' = 'true'::jsonb AND length(btrim(COALESCE(x->>'cortesia_motivo', ''))) >= 3 THEN NULL
      ELSE 'sem_valor' END
    FROM (SELECT CASE WHEN x->>'unit_price' ~ '^[0-9]+(\.[0-9]+)?$' THEN (x->>'unit_price')::numeric ELSE 0 END AS valor) v
$function$
