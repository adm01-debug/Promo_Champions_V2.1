-- types-drift: pre-migration
-- BTN-01: o editor rapido de valor no card do Pipeline nao tinha para onde
-- gravar. A unica RPC de correcao propria, `update_own_sale`, aceitava cliente,
-- produto, categoria e origem, mas nao o valor do negocio -- e `sales.amount`
-- alimenta previsao, comissao e ranking, entao nao podia ser escrito sem regra.
--
-- Esta migration acrescenta `p_amount` com a MESMA regra ja em producao para
-- desconto de orcamento (`quotes_trava_desconto_acima_da_alcada`, schema.sql:23975):
-- baixar o valor do negocio e, na pratica, conceder desconto, logo so vale
-- dentro da alcada vigente do vendedor (`comercial_alcada_vigente`, schema.sql:15382,
-- padrao 10% enquanto o Coordenador Comercial nao gravar outro). Subir o valor
-- nao consome alcada. Admin e gestor seguem sem limite, como no resto da tabela.
--
-- O parametro entra por DROP + CREATE, e nao por CREATE OR REPLACE com argumento
-- novo, porque um argumento a mais cria OUTRA assinatura: as duas conviveriam,
-- o PostgREST nao saberia escolher ("could not choose best candidate function")
-- e a nova nasceria sem os GRANTs que a migration 20260711134320 deu por
-- assinatura exata (schema.sql:33011-33012).

DROP FUNCTION IF EXISTS public.update_own_sale(uuid, text, text, text, text);

-- SECURITY DEFINER e de projeto, nao descuido: desde 20260412115357 a policy de
-- UPDATE em `sales` e so de admin/gestor, e esta RPC e a unica porta pela qual o
-- vendedor corrige a propria linha. INVOKER aqui desligaria a correcao inteira.
CREATE FUNCTION public.update_own_sale(
  p_sale_id uuid,
  p_client_name text DEFAULT NULL,
  p_product_name text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_amount numeric DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
$$;

-- Grants minimos, iguais aos da assinatura antiga (schema.sql:33011-33012):
-- o DROP levou os GRANTs junto, e sem isto o vendedor levaria 42501 do PostgREST.
REVOKE EXECUTE ON FUNCTION public.update_own_sale(uuid, text, text, text, text, numeric) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_own_sale(uuid, text, text, text, text, numeric) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_own_sale(uuid, text, text, text, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_own_sale(uuid, text, text, text, text, numeric) TO service_role;
