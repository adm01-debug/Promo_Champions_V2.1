CREATE OR REPLACE FUNCTION private.entregas_limpas(p jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'entrega_ref', e.n::text,
           'singu_endereco_id', NULLIF(btrim(e.v->>'singu_endereco_id'), ''),
           'razao_social', left(NULLIF(btrim(e.v->>'razao_social'), ''), 200),
           'cnpj', private.cnpj_limpo(e.v->>'cnpj'),
           'logradouro', left(NULLIF(btrim(e.v->>'logradouro'), ''), 200),
           'numero', left(NULLIF(btrim(e.v->>'numero'), ''), 20),
           'complemento', left(NULLIF(btrim(e.v->>'complemento'), ''), 100),
           'bairro', left(NULLIF(btrim(e.v->>'bairro'), ''), 100),
           'cidade', left(NULLIF(btrim(e.v->>'cidade'), ''), 100),
           'uf', upper(NULLIF(btrim(e.v->>'uf'), '')),
           'cep', NULLIF(regexp_replace(COALESCE(e.v->>'cep', ''), '[^0-9]', '', 'g'), ''),
           'municipio_ibge', NULLIF(btrim(e.v->>'municipio_ibge'), ''),
           'itens', (SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                              'champions_item_id', NULLIF(btrim(i.v->>'champions_item_id'), ''),
                              'gifts_item_id', NULLIF(btrim(i.v->>'gifts_item_id'), ''),
                              'quantidade', (i.v->>'quantidade')::numeric)) ORDER BY i.n)
                       FROM jsonb_array_elements(CASE WHEN jsonb_typeof(e.v->'itens') = 'array' THEN e.v->'itens' ELSE '[]' END)
                            WITH ORDINALITY i(v, n)
                      WHERE i.v->>'quantidade' ~ '^[0-9]+([.][0-9]+)?$' AND (i.v->>'quantidade')::numeric > 0)
         )) ORDER BY e.n), '[]'::jsonb)
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p) = 'array' THEN p ELSE '[]' END) WITH ORDINALITY e(v, n)
   WHERE jsonb_typeof(e.v) = 'object'
$function$
