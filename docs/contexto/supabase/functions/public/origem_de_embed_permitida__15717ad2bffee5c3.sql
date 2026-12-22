CREATE OR REPLACE FUNCTION public.origem_de_embed_permitida(_permitidos text[], _origem text, _em_iframe boolean)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  WITH ctx AS (
    -- Equivale a new URL(origem).hostname: sem esquema não há host (o
    -- TypeScript devolve false porque new URL lança), e a porta fica de fora.
    SELECT substring(lower(COALESCE(_origem, '')) FROM '^[a-z][a-z0-9+.-]*://([^/?#:]+)') AS host
  )
  SELECT CASE
    WHEN _permitidos IS NULL OR array_length(_permitidos, 1) IS NULL THEN true
    WHEN NOT COALESCE(_em_iframe, false) THEN true
    ELSE EXISTS (
      SELECT 1
        FROM ctx, unnest(_permitidos) AS d(dominio)
       WHERE ctx.host IS NOT NULL
         AND ctx.host <> ''
         AND NULLIF(lower(d.dominio), '') IS NOT NULL
         AND (
           ctx.host = lower(d.dominio)
           -- right()/length() em vez de LIKE: domínio com '_' ou '%' não pode
           -- virar curinga e liberar origem alheia.
           OR right(ctx.host, length(d.dominio) + 1) = '.' || lower(d.dominio)
         )
    )
  END
$function$
