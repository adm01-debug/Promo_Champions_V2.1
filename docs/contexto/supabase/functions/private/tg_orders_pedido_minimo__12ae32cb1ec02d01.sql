CREATE OR REPLACE FUNCTION private.tg_orders_pedido_minimo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_formalizado constant text[] := ARRAY['confirmed', 'preparing', 'shipped', 'delivered'];
  v_param record;
  v_moeda text;
  v_taxa  numeric;
  v_valor numeric;
  v_texto text;
BEGIN
  IF NEW.status IS NULL OR NOT (NEW.status = ANY (c_formalizado)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (c_formalizado) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  SELECT q.currency, q.exchange_rate INTO v_moeda, v_taxa FROM public.quotes q WHERE q.id = NEW.quote_id;
  v_valor := private.valor_em_reais(NEW.total, v_moeda, v_taxa);
  IF v_param.pedido_minimo IS NULL
     OR v_valor >= v_param.pedido_minimo
     OR private.pedido_minimo_liberado(NEW.quote_id, v_valor) THEN
    RETURN NEW;
  END IF;

  IF v_param.pedido_minimo_modo = 'bloquear' AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, o pedido so e confirmado com excecao aprovada pelo Coordenador Comercial ou pela Coordenacao do Financeiro.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;

  v_texto := 'Pedido ' || COALESCE(NEW.order_number, NEW.id::text) || ' de R$ '
             || replace(to_char(v_valor, 'FM999999999990.00'), '.', ',');
  IF v_param.pedido_minimo_modo = 'bloquear' THEN
    -- Integracao: segura em vez de recusar, para nao perder o pedido.
    NEW.status := CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE 'pending' END;
    PERFORM private.pedido_minimo_solicitar(NEW.quote_id);
    PERFORM private.pedido_minimo_avisar(NULL, 'Pedido abaixo do minimo aguardando excecao', v_texto,
      '/acompanhamento-pedidos/' || NEW.id, 'Ver pedido',
      jsonb_build_object('order_id', NEW.id, 'quote_id', NEW.quote_id, 'segurado', true));
  ELSE
    PERFORM private.pedido_minimo_avisar(auth.uid(), 'Pedido confirmado abaixo do minimo', v_texto,
      '/acompanhamento-pedidos/' || NEW.id, 'Ver pedido',
      jsonb_build_object('order_id', NEW.id, 'quote_id', NEW.quote_id, 'segurado', false));
  END IF;
  RETURN NEW;
END;
$function$
