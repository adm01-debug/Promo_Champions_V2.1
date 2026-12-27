-- types-drift: pre-migration
-- Excecao de pedido minimo aprovada pelo Coordenador Comercial, valendo no orcamento e no
-- pedido (o minimo de R$ 3.500 e decisao de 15/12/2026; o parametro e de 20270331000000).
--
-- O modo do parametro continua em 'avisar'. Quem escolhe 'bloquear' e a gestao, na tela
-- /admin/regras-do-orcamento; esta migration deixa os dois modos completos:
--
-- 1. comercial_excecao aceita o tipo 'pedido_minimo'. O banco confere o orcamento, guarda
--    o valor dele em reais (valor_referencia) e avisa quem decide. Quem pede nao decide.
-- 2. A excecao aprovada vale para aquele orcamento e por aquele valor ou mais: baixar o
--    preco depois de aprovado exige outra excecao.
-- 3. Orcamento: conferido em toda passagem para enviado ou aprovado, e de novo quando o
--    valor, a moeda ou a taxa mudam. Outra moeda e comparada em reais, pela taxa do
--    orcamento.
-- 4. Pedido: conferido ao ser confirmado, por qualquer caminho. 'bloquear' + usuario =
--    recusa com o motivo; 'bloquear' + integracao = o pedido fica pendente e a gestao e
--    avisada (nada se perde); 'avisar' = confirma e a gestao e avisada.
--    Pedido que ja estava confirmado nao muda.
--
-- Rollback: DROP TRIGGER trg_confere_minimo_na_confirmacao ON public.orders; DROP TRIGGER
-- trg_comercial_excecao_minimo_confere e trg_comercial_excecao_minimo_avisa ON
-- public.comercial_excecao; e recriar private.tg_quotes_pedido_minimo (com o gatilho) e
-- public.orcamento_preparar_envio da 20270331000000.

BEGIN;

ALTER TABLE public.comercial_excecao DROP CONSTRAINT IF EXISTS comercial_excecao_tipo_check;
ALTER TABLE public.comercial_excecao ADD CONSTRAINT comercial_excecao_tipo_check
  CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text, 'desconto'::text, 'pedido_minimo'::text]));
ALTER TABLE public.comercial_excecao ADD COLUMN IF NOT EXISTS valor_referencia numeric(15,2);
COMMENT ON COLUMN public.comercial_excecao.valor_referencia IS
  'So no tipo pedido_minimo: valor do orcamento, em reais, quando a excecao foi pedida. A aprovacao vale desse valor para cima.';

CREATE UNIQUE INDEX IF NOT EXISTS comercial_excecao_minimo_uma_pendente
  ON public.comercial_excecao (referencia_id)
  WHERE tipo = 'pedido_minimo' AND COALESCE(decisao, 'pendente') = 'pendente';

-- ------------------------------------------------------------------ apoio
-- Em reais, pela taxa do orcamento. Sem taxa em outra moeda nao ha o que comparar: zero.
CREATE OR REPLACE FUNCTION private.valor_em_reais(p_valor numeric, p_moeda text, p_taxa numeric)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT round(COALESCE(p_valor, 0)
         * CASE WHEN COALESCE(p_moeda, 'BRL') = 'BRL' THEN 1 ELSE GREATEST(COALESCE(p_taxa, 0), 0) END, 2)
$$;

CREATE OR REPLACE FUNCTION private.pedido_minimo_liberado(p_quote_id uuid, p_valor numeric)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.comercial_excecao e
     WHERE e.tipo = 'pedido_minimo'
       AND e.referencia_id = p_quote_id
       AND e.decisao = 'aprovada'
       AND COALESCE(p_valor, 0) >= e.valor_referencia)
$$;

-- Avisa o Coordenador Comercial; enquanto ninguem tiver o papel, avisa a gestao.
CREATE OR REPLACE FUNCTION private.pedido_minimo_avisar(
  p_menos uuid, p_titulo text, p_texto text, p_url text, p_rotulo text, p_metadata jsonb
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications
    (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT r.user_id, 'excecao_pedido_minimo', p_titulo, p_texto,
         'approval', 'high', p_url, p_rotulo, p_metadata
    FROM public.user_roles r
   WHERE r.user_id IS DISTINCT FROM p_menos
     AND (r.role::text = 'coordenador_comercial'
          OR (r.role::text IN ('admin', 'manager')
              AND NOT EXISTS (SELECT 1 FROM public.user_roles c
                               WHERE c.role::text = 'coordenador_comercial'
                                 AND c.user_id IS DISTINCT FROM p_menos)))
$$;

-- ------------------------------------------------------------------ 1. a excecao
CREATE OR REPLACE FUNCTION private.tg_excecao_pedido_minimo_confere()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
    RETURN NEW;
  END IF;

  IF NEW.tipo <> 'pedido_minimo' THEN
    RETURN NEW;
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
  IF v_q.status = 'converted'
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
$$;

DROP TRIGGER IF EXISTS trg_comercial_excecao_minimo_confere ON public.comercial_excecao;
CREATE TRIGGER trg_comercial_excecao_minimo_confere
  BEFORE INSERT OR UPDATE ON public.comercial_excecao
  FOR EACH ROW EXECUTE FUNCTION private.tg_excecao_pedido_minimo_confere();

CREATE OR REPLACE FUNCTION private.tg_excecao_pedido_minimo_avisa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_texto text;
  v_meta  jsonb := jsonb_build_object('quote_id', NEW.referencia_id, 'excecao_id', NEW.id);
BEGIN
  SELECT COALESCE(NULLIF(btrim(q.quote_number), ''), q.title) || ' (R$ '
         || replace(to_char(NEW.valor_referencia, 'FM999999999990.00'), '.', ',') || ')'
    INTO v_texto
    FROM public.quotes q WHERE q.id = NEW.referencia_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM private.pedido_minimo_avisar(
      NEW.solicitado_por, 'Orcamento abaixo do minimo aguardando decisao',
      v_texto || ': ' || btrim(NEW.motivo), '/admin/regras-do-orcamento', 'Decidir', v_meta);
  ELSIF NEW.decisao IS DISTINCT FROM OLD.decisao
        AND NEW.decisao IN ('aprovada', 'recusada')
        AND NEW.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications
      (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    VALUES (NEW.solicitado_por, 'excecao_pedido_minimo',
            CASE NEW.decisao WHEN 'aprovada' THEN 'Pode seguir: excecao de pedido minimo aprovada'
                             ELSE 'Excecao de pedido minimo recusada' END,
            v_texto || COALESCE(': ' || NULLIF(btrim(NEW.observacao), ''), ''),
            'approval', 'high', '/orcamentos?orcamento=' || NEW.referencia_id, 'Abrir orcamento', v_meta);
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_excecao_minimo_avisa ON public.comercial_excecao;
CREATE TRIGGER trg_comercial_excecao_minimo_avisa
  AFTER INSERT OR UPDATE OF decisao ON public.comercial_excecao
  FOR EACH ROW WHEN (NEW.tipo = 'pedido_minimo')
  EXECUTE FUNCTION private.tg_excecao_pedido_minimo_avisa();

-- ------------------------------------------------------------------ 2. o orcamento
CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_param record;
  v_valor numeric := private.valor_em_reais(NEW.total_value, NEW.currency, NEW.exchange_rate);
BEGIN
  IF auth.uid() IS NULL OR NEW.status NOT IN ('sent', 'approved', 'accepted', 'won') THEN
    RETURN NEW;
  END IF;
  -- Toda passagem de situacao e toda mudanca de valor; editar outro campo nao confere.
  IF TG_OP = 'UPDATE'
     AND NEW.status IS NOT DISTINCT FROM OLD.status
     AND v_valor = private.valor_em_reais(OLD.total_value, OLD.currency, OLD.exchange_rate) THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  IF v_param.pedido_minimo_modo = 'bloquear'
     AND v_valor < v_param.pedido_minimo
     AND NOT private.pedido_minimo_liberado(NEW.id, v_valor) THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, so com excecao aprovada pelo Coordenador Comercial.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotes_pedido_minimo ON public.quotes;
CREATE TRIGGER trg_quotes_pedido_minimo
  BEFORE INSERT OR UPDATE OF status, total_value, currency, exchange_rate ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_pedido_minimo();

-- Chamada pela edge antes do e-mail: confere em qualquer situacao do orcamento e, quando
-- libera, garante validade que ainda nao passou.
CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q         public.quotes%ROWTYPE;
  v_param     record;
  v_valor     numeric;
  v_abaixo    boolean;
  v_bloqueado boolean;
  v_hoje      date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_teto      date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_valor := private.valor_em_reais(v_q.total_value, v_q.currency, v_q.exchange_rate);
  v_abaixo := v_valor < v_param.pedido_minimo;
  v_bloqueado := v_abaixo
                 AND v_param.pedido_minimo_modo = 'bloquear'
                 AND NOT private.pedido_minimo_liberado(p_quote_id, v_valor);

  IF v_q.status IN ('draft', 'expired', 'rejected') AND NOT v_bloqueado THEN
    v_teto := v_hoje + v_param.validade_dias;
    IF v_q.valid_until IS NULL OR v_q.valid_until > v_teto OR v_q.valid_until < v_hoje THEN
      UPDATE public.quotes SET valid_until = v_teto WHERE id = p_quote_id;
      v_q.valid_until := v_teto;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'valid_until', v_q.valid_until,
    'pedido_minimo', v_param.pedido_minimo,
    'abaixo_do_minimo', v_abaixo,
    'bloqueado', v_bloqueado
  );
END;
$$;

-- ------------------------------------------------------------------ 3. o pedido
CREATE OR REPLACE FUNCTION private.tg_orders_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, o pedido so e confirmado com excecao aprovada pelo Coordenador Comercial.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;

  v_texto := 'Pedido ' || COALESCE(NEW.order_number, NEW.id::text) || ' de R$ '
             || replace(to_char(v_valor, 'FM999999999990.00'), '.', ',');
  IF v_param.pedido_minimo_modo = 'bloquear' THEN
    -- Integracao: segura em vez de recusar, para nao perder o pedido.
    NEW.status := CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE 'pending' END;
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
$$;

-- O nome vem antes de trg_log_order_status_change: a trilha so registra o que valeu.
DROP TRIGGER IF EXISTS trg_confere_minimo_na_confirmacao ON public.orders;
CREATE TRIGGER trg_confere_minimo_na_confirmacao
  BEFORE INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.tg_orders_pedido_minimo();

REVOKE ALL ON FUNCTION private.valor_em_reais(numeric, text, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_minimo_liberado(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_minimo_avisar(uuid, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_excecao_pedido_minimo_confere() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_excecao_pedido_minimo_avisa() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_pedido_minimo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_pedido_minimo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orcamento_preparar_envio(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.orcamento_preparar_envio(uuid) TO service_role;

COMMIT;
