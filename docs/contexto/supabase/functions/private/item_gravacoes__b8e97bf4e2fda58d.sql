CREATE OR REPLACE FUNCTION private.item_gravacoes(i order_items)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(jsonb_agg(p), '[]'::jsonb)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(i.personalizacao) = 'array' THEN i.personalizacao ELSE '[]' END) p
   WHERE jsonb_typeof(p) = 'object' AND p ?| ARRAY['technique_name', 'location_name', 'gifts_tecnica_id']
$function$
