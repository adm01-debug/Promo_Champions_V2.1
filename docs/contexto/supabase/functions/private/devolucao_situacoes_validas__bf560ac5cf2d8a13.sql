CREATE OR REPLACE FUNCTION private.devolucao_situacoes_validas(p_frente text, p_de text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN p_frente IS NULL THEN CASE WHEN p_de IN ('aberta', 'em_andamento') THEN ARRAY['cancelada'] ELSE ARRAY[]::text[] END
    WHEN p_frente IN ('logistica', 'nota', 'reposicao') THEN
      CASE p_de
        WHEN 'pendente' THEN ARRAY['em_andamento', 'cancelada']
        WHEN 'em_andamento' THEN ARRAY['concluida', 'cancelada']
        ELSE ARRAY[]::text[]
      END
    ELSE ARRAY[]::text[]
  END
$function$
