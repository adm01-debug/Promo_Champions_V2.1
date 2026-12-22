CREATE OR REPLACE FUNCTION public.comercial_alcada_listar()
 RETURNS TABLE(id uuid, salesperson_id uuid, vendedor text, percentual numeric, vigencia_inicio date, vigencia_fim date, motivo text, criado_em timestamp with time zone, vigente boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT a.id,
         a.salesperson_id,
         COALESCE(s.name, 'Padrao geral') AS vendedor,
         a.percentual,
         a.vigencia_inicio,
         a.vigencia_fim,
         a.motivo,
         a.criado_em,
         (a.vigencia_inicio <= CURRENT_DATE
          AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)) AS vigente
  FROM public.comercial_alcada_desconto a
  LEFT JOIN public.salespeople s ON s.id = a.salesperson_id
  ORDER BY a.salesperson_id NULLS FIRST, a.vigencia_inicio DESC
$function$
