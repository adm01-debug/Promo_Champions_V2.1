CREATE OR REPLACE FUNCTION private.item_quem_grava(i order_items)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  SELECT CASE
      WHEN i.eh_frete THEN 'nenhuma'
      WHEN i.gravacao_externa THEN 'fornecedor'
      WHEN NOT i.gravacao_externa THEN CASE WHEN g.n > 0 OR NULLIF(btrim(i.tecnica), '') IS NOT NULL THEN 'interna' ELSE 'nenhuma' END
      WHEN g.n = 0 OR g.fora + g.dentro < g.n THEN 'nao_informado'
      WHEN g.dentro = 0 THEN 'fornecedor'
      WHEN g.fora = 0 THEN 'interna'
      ELSE 'misto' END
    FROM (SELECT count(*) AS n, count(*) FILTER (WHERE p->'gravacao_externa' = 'true'::jsonb) AS fora, count(*) FILTER (WHERE p->'gravacao_externa' = 'false'::jsonb) AS dentro
            FROM jsonb_array_elements(private.item_gravacoes(i)) p) g
$function$
