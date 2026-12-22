CREATE OR REPLACE FUNCTION public.update_own_sale(p_sale_id uuid, p_client_name text DEFAULT NULL::text, p_product_name text DEFAULT NULL::text, p_category text DEFAULT NULL::text, p_source text DEFAULT NULL::text, p_amount numeric DEFAULT NULL::numeric)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_salesperson_id uuid;
  v_amount_atual numeric;
  v_alcada record;
  v_queda_pct numeric;
BEGIN
  v_salesperson_id := get_current_salesperson_id();
  IF v_salesperson_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated as a salesperson';
  END IF;

  IF p_amount IS NOT NULL THEN
    IF p_amount <= 0 THEN
      RAISE EXCEPTION 'valor_invalido: o valor do negocio tem de ser maior que zero'
        USING ERRCODE = '22023';
    END IF;

    SELECT amount INTO v_amount_atual
    FROM public.sales
    WHERE id = p_sale_id
      AND salesperson_id = v_salesperson_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Sale not found or not owned by you';
    END IF;

    -- Admin/gestor corrige valor sem teto; vendedor so baixa dentro da alcada.
    -- Valor atual <= 0 nao tem percentual que faca sentido: nada a proteger.
    IF NOT is_admin_or_manager()
       AND v_amount_atual > 0
       AND p_amount < v_amount_atual
    THEN
      SELECT * INTO v_alcada FROM public.comercial_alcada_vigente(v_salesperson_id);
      v_queda_pct := (v_amount_atual - p_amount) / v_amount_atual * 100;

      IF v_queda_pct > v_alcada.percentual THEN
        RAISE EXCEPTION
          'valor_abaixo_da_alcada: queda de % por cento supera a alcada de % por cento (%)',
          round(v_queda_pct, 2), v_alcada.percentual, v_alcada.origem
          USING ERRCODE = '42501',
                HINT = 'Peca a correcao ao gestor ou ao Coordenador Comercial.';
      END IF;
    END IF;
  END IF;

  UPDATE public.sales SET
    client_name = COALESCE(p_client_name, client_name),
    product_name = COALESCE(p_product_name, product_name),
    category = COALESCE(p_category, category),
    source = COALESCE(p_source, source),
    amount = COALESCE(p_amount, amount),
    updated_at = now()
  WHERE id = p_sale_id
    AND salesperson_id = v_salesperson_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale not found or not owned by you';
  END IF;

  RETURN true;
END;
$function$
