CREATE OR REPLACE FUNCTION public.quotes_trava_desconto_acima_da_alcada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_alcada record;
  v_aprovado numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Rascunho pode ter qualquer desconto: e onde o vendedor monta a proposta e
  -- pede a aprovacao. So a saida do rascunho (envio/fechamento) trava.
  IF NEW.status = 'draft' THEN
    RETURN NEW;
  END IF;

  IF NEW.discount_percent IS NULL OR NEW.discount_percent <= 0 THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_alcada FROM public.comercial_alcada_vigente(NEW.created_by);

  IF NEW.discount_percent <= v_alcada.percentual THEN
    RETURN NEW;
  END IF;

  SELECT MAX(percentual_concedido) INTO v_aprovado
  FROM public.approval_requests
  WHERE quote_id = NEW.id
    AND status = 'approved'
    AND percentual_concedido IS NOT NULL;

  IF v_aprovado IS NOT NULL AND NEW.discount_percent <= v_aprovado THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'desconto_acima_da_alcada: % > % (%), abra o pedido de aprovacao',
    NEW.discount_percent, v_alcada.percentual, v_alcada.origem
    USING ERRCODE = '42501',
          HINT = 'Use comercial_desconto_solicitar(quote_id, percentual) e aguarde o Coordenador Comercial.';
END;
$function$
