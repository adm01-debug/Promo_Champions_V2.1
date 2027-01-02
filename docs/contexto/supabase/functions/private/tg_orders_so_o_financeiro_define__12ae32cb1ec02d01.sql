CREATE OR REPLACE FUNCTION private.tg_orders_so_o_financeiro_define()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Pedido nasce antes da analise: nada disto vem de quem o cria.
    NEW.sinal_percentual := NULL; NEW.sinal_valor := NULL; NEW.modo_fiscal := NULL; NEW.modo_fiscal_versao := NULL;
    NEW.modo_fiscal_em := NULL; NEW.modo_fiscal_motivo := NULL; NEW.credit_refusal_reason := NULL;
    NEW.modo_fiscal_a_conferir := NULL; NEW.sinal_pago_em := NULL;
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.sinal_percentual := OLD.sinal_percentual; NEW.sinal_valor := OLD.sinal_valor;
    NEW.modo_fiscal := OLD.modo_fiscal; NEW.modo_fiscal_versao := OLD.modo_fiscal_versao;
    NEW.modo_fiscal_em := OLD.modo_fiscal_em; NEW.modo_fiscal_motivo := OLD.modo_fiscal_motivo;
    NEW.credit_refusal_reason := OLD.credit_refusal_reason; NEW.modo_fiscal_a_conferir := OLD.modo_fiscal_a_conferir;
    NEW.sinal_pago_em := OLD.sinal_pago_em;
  END IF;
  RETURN NEW;
END;
$function$
