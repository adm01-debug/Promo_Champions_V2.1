CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0, p_month date DEFAULT NULL::date)
 RETURNS TABLE(rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- p_month e a data da venda (nula na tela: hoje). DEFINER: as tabelas do DP nao tem
  -- acesso para usuario logado, e a mesma conta roda na tela do vendedor.
  WITH avisos AS (
    SELECT c.*, COALESCE(p_month, (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS dia
      FROM private.vendedor_dp v
      JOIN private.comissao_percentual_dp c ON c.dp_colaborador_id = v.dp_colaborador_id
     WHERE v.salesperson_id = p_salesperson_id
  ), valor AS (
    -- De cada regra, o ultimo percentual que ja comecou na data da venda.
    SELECT DISTINCT ON (a.regra) a.*
      FROM avisos a
     WHERE a.vigencia_inicio <= a.dia
     ORDER BY a.regra, a.ocorrido_em DESC, a.recebido_em DESC
  )
  SELECT NULL::uuid, COALESCE(
    (SELECT u.percentual
       FROM valor u
       LEFT JOIN LATERAL (
         -- Encerramento avulso posterior a ele; o mais novo manda.
         SELECT f.vigencia_fim FROM avisos f
          WHERE f.regra = u.regra AND f.percentual IS NULL AND f.ocorrido_em >= u.ocorrido_em
          ORDER BY f.ocorrido_em DESC, f.recebido_em DESC
          LIMIT 1) f ON true
      WHERE COALESCE(f.vigencia_fim, u.vigencia_fim, u.dia) >= u.dia
      ORDER BY u.ocorrido_em DESC, u.recebido_em DESC
      LIMIT 1),
    -- Sem a chave (ou com valor que nao e percentual), 4%.
    (SELECT (c.value #>> '{}')::numeric FROM public.app_config c
      WHERE c.key = 'comissao.percentual_padrao'
        AND (c.value #>> '{}') ~ '^[0-9]{1,2}([.][0-9]{1,2})?$'),
    4.00);
$function$
