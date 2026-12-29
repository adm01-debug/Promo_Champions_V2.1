CREATE OR REPLACE FUNCTION private.modo_fiscal_nome(p_modo text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT CASE p_modo WHEN 'remessa_e_venda_apos_entrega' THEN 'remessa agora e nota de venda depois da entrega'
                     WHEN 'venda_na_saida' THEN 'nota de venda na saida' END
$function$
