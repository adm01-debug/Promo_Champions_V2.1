CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0, p_month date DEFAULT NULL::date)
 RETURNS TABLE(rule_id uuid, percentage numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH cfg AS (
    -- Etapa 120: taxa fixada pelo gestor para este vendedor neste mes. `p_month`
    -- NULL (a UI nao manda data) significa mes corrente. Vale como override.
    SELECT c.rate
    FROM public.salesperson_commission_configs c
    WHERE c.salesperson_id = p_salesperson_id
      AND c.month = date_trunc('month', COALESCE(p_month, now()))::date
    LIMIT 1
  ), regra AS (
    -- Mesma ordem de 20261013130000: regra do vendedor > match de categoria >
    -- faixa de valor > prioridade > global. Uma copia a menos no codigo.
    SELECT r.id, r.percentage
    FROM public.commission_rules r
    WHERE r.is_active = true
      AND (r.salesperson_id = p_salesperson_id OR r.salesperson_id IS NULL)
      AND (r.category IS NULL OR r.category = p_category)
      -- Sem COALESCE no valor de proposito: e a mesma expressao do trigger
      -- original (`NEW.amount >= COALESCE(min_amount, 0)`), entao amount NULL
      -- continua nao casando faixa nenhuma.
      AND p_amount >= COALESCE(r.min_amount, 0)
      AND (r.max_amount IS NULL OR p_amount <= r.max_amount)
    ORDER BY
      -- NULLS LAST e obrigatorio: `salesperson_id = p_salesperson_id` devolve NULL
      -- para regra global, e o DESC do formato antigo punha NULL primeiro.
      (r.salesperson_id = p_salesperson_id) DESC NULLS LAST,
      (r.category IS NOT NULL) DESC,
      r.priority DESC
    LIMIT 1
  )
  SELECT NULL::uuid, cfg.rate FROM cfg
  UNION ALL
  SELECT regra.id, regra.percentage FROM regra WHERE NOT EXISTS (SELECT 1 FROM cfg);
$function$
