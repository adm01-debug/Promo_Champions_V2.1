CREATE OR REPLACE FUNCTION private.tg_excecao_pedido_minimo_confere()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_q public.quotes%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF 'pedido_minimo' NOT IN (OLD.tipo, NEW.tipo) THEN
      RETURN NEW;
    END IF;
    IF (NEW.tipo, NEW.referencia_id, NEW.valor_referencia, NEW.solicitado_por)
       IS DISTINCT FROM (OLD.tipo, OLD.referencia_id, OLD.valor_referencia, OLD.solicitado_por) THEN
      RAISE EXCEPTION '[EXCECAO_NAO_MUDA] A excecao vale para o orcamento e o valor em que foi pedida.'
        USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.decisao IS DISTINCT FROM OLD.decisao AND OLD.solicitado_por = auth.uid() THEN
      RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu a excecao nao pode decidir.'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.decisao IS DISTINCT FROM OLD.decisao AND NOT public.pode_decidir_pedido_minimo() THEN
      RAISE EXCEPTION '[SO_COORDENACAO_DECIDE] Pedido abaixo do minimo so e decidido pelo %.'
        , 'Coordenador Comercial ou pela Coordenacao do Financeiro'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.tipo <> 'pedido_minimo' THEN
    RETURN NEW;
  END IF;
  -- Gente logada so cria pendente (policy de insert); sem usuario, vale a mesma regra.
  IF auth.uid() IS NULL AND COALESCE(NEW.decisao, 'pendente') <> 'pendente' THEN
    RAISE EXCEPTION '[SO_COORDENACAO_DECIDE] A excecao de pedido minimo nasce pendente.'
      USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_q FROM public.quotes WHERE id = NEW.referencia_id;
  -- Orcamento de outro vendedor responde igual a orcamento inexistente.
  IF v_q.id IS NULL
     OR (auth.uid() IS NOT NULL
         AND NOT (public.pode_aprovar_comercial()
                  OR COALESCE(v_q.created_by = public.get_current_salesperson_id(), false))) THEN
    RAISE EXCEPTION '[ORCAMENTO_NAO_ENCONTRADO] Orcamento nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF char_length(btrim(COALESCE(NEW.motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique por que este orcamento sai abaixo do minimo.'
      USING ERRCODE = 'check_violation';
  END IF;
  -- Convertido com o pedido ainda esperando (integracao) continua podendo pedir. Dentro do
  -- gatilho do pedido (profundidade 2) a linha que espera ainda nao esta gravada.
  IF (v_q.status = 'converted' AND pg_trigger_depth() < 2
      AND NOT EXISTS (SELECT 1 FROM public.orders o
                       WHERE o.quote_id = v_q.id AND o.status = 'pending'))
     OR EXISTS (SELECT 1 FROM public.orders o
                 WHERE o.quote_id = v_q.id
                   AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')) THEN
    RAISE EXCEPTION '[ORCAMENTO_FORA_DE_FASE] Este orcamento ja virou pedido confirmado.'
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.valor_referencia := private.valor_em_reais(v_q.total_value, v_q.currency, v_q.exchange_rate);
  IF NEW.valor_referencia <= 0 THEN
    RAISE EXCEPTION '[ORCAMENTO_SEM_VALOR] Feche o valor do orcamento antes de pedir a excecao.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$
