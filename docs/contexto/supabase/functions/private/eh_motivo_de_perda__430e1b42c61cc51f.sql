CREATE OR REPLACE FUNCTION private.eh_motivo_de_perda(p_motivo text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT COALESCE(p_motivo = ANY (ARRAY[
    'Valor',
    'Prazo',
    'Atendimento',
    'Desistiu da compra',
    'Perdeu para concorrente',
    'Sem resposta',
    'Sem estoque/produto'
  ]::text[]), false)
$function$
