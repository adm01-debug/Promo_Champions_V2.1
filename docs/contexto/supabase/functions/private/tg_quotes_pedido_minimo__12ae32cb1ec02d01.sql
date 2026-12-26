CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_param record;
BEGIN
  IF auth.uid() IS NULL
     OR NEW.status NOT IN ('sent', 'approved', 'accepted', 'won')
     OR COALESCE(NEW.currency, 'BRL') <> 'BRL' THEN
    RETURN NEW;
  END IF;
  -- Confere na saida do rascunho e quando o valor muda; o que ja foi enviado antes
  -- do parametro segue ate o fim.
  IF TG_OP = 'UPDATE'
     AND OLD.status <> 'draft'
     AND NEW.total_value IS NOT DISTINCT FROM OLD.total_value THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  IF v_param.pedido_minimo_modo = 'bloquear'
     AND COALESCE(NEW.total_value, 0) < v_param.pedido_minimo THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
