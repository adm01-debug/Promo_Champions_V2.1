-- Resgatado de volume Docker orfao (esquema 883c085a910c); NAO e migration.
-- Itens: FUNCTION:dbg3, FUNCTION:dbg_rule
-- Bancos de origem (exemplos): 7cfb44e10d36/postgres (+0)

CREATE FUNCTION private.dbg3(p_salesperson_id uuid) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT count(*)::int FROM public.commission_rules c WHERE c.salesperson_id = p_salesperson_id $$;
CREATE FUNCTION private.dbg_rule(p_salesperson_id uuid, p_category text DEFAULT NULL::text, p_amount numeric DEFAULT 0) RETURNS uuid
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT c.id FROM public.commission_rules c
  WHERE c.is_active = true
    AND (c.salesperson_id = p_salesperson_id OR c.salesperson_id IS NULL)
    AND (c.category IS NULL OR c.category = p_category)
    AND COALESCE(p_amount, 0) >= COALESCE(c.min_amount, 0)
    AND (c.max_amount IS NULL OR COALESCE(p_amount, 0) <= c.max_amount)
  ORDER BY (c.salesperson_id = p_salesperson_id) DESC, (c.category IS NOT NULL) DESC, c.priority DESC
  LIMIT 1
$$;
