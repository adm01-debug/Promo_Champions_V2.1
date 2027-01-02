CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_param record;
  v_valor numeric := private.valor_em_reais(NEW.total_value, NEW.currency, NEW.exchange_rate);
  v_antes numeric;
BEGIN
  IF auth.uid() IS NULL OR NEW.status NOT IN ('sent', 'approved', 'accepted', 'won', 'converted') THEN
    RETURN NEW;
  END IF;
  -- Toda passagem de situacao e toda mudanca de valor; editar outro campo nao confere.
  IF TG_OP = 'UPDATE' THEN
    v_antes := private.valor_em_reais(OLD.total_value, OLD.currency, OLD.exchange_rate);
    IF NEW.status IS NOT DISTINCT FROM OLD.status AND v_valor = v_antes THEN
      RETURN NEW;
    END IF;
    -- Aprovado que vira pedido: quem confere e o pedido (tg_orders_pedido_minimo), e o que ja
    -- estava confirmado nao muda. Depois de convertido, subir o valor nao pede nada.
    IF NEW.status = 'converted'
       AND OLD.status IN ('approved', 'accepted', 'won', 'converted')
       AND v_valor >= v_antes THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  IF v_param.pedido_minimo_modo = 'bloquear'
     AND v_valor < v_param.pedido_minimo
     AND NOT private.pedido_minimo_liberado(NEW.id, v_valor) THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, so com excecao aprovada pelo Coordenador Comercial ou pela Coordenacao do Financeiro.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
