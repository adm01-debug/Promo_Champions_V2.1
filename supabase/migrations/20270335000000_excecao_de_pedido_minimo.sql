-- types-drift: pre-migration
-- Orcamento abaixo do pedido minimo so sai com excecao aprovada pelo Coordenador
-- Comercial (decisao de 26/12/2026; o minimo de R$ 3.500 e de 15/12/2026).
--
-- A 20270331000000 deixou o minimo como aviso porque faltava decidir o que ocorre
-- abaixo dele. Agora bloqueia, e a saida e a mesma porta que ja existe para frete e
-- prazo: comercial_excecao.
--
-- 1. comercial_excecao aceita o tipo 'pedido_minimo'. O banco confere o orcamento,
--    guarda o valor dele no pedido (valor_referencia) e avisa quem decide.
-- 2. A excecao aprovada vale para aquele orcamento e por aquele valor ou mais: baixar
--    o preco depois de aprovado exige outra excecao.
-- 3. O modo em vigor passa de 'avisar' para 'bloquear', como linha nova do historico
--    do parametro e so se ninguem o mudou pela tela. Volta pela mesma tela.
--
-- Rollback: gravar 'avisar' em /admin/regras-do-orcamento e recriar
-- private.tg_quotes_pedido_minimo e public.orcamento_preparar_envio da 20270331000000.

BEGIN;

ALTER TABLE public.comercial_excecao DROP CONSTRAINT IF EXISTS comercial_excecao_tipo_check;
ALTER TABLE public.comercial_excecao ADD CONSTRAINT comercial_excecao_tipo_check
  CHECK (tipo = ANY (ARRAY['frete'::text, 'prazo'::text, 'desconto'::text, 'pedido_minimo'::text]));
ALTER TABLE public.comercial_excecao ADD COLUMN IF NOT EXISTS valor_referencia numeric(15,2);
COMMENT ON COLUMN public.comercial_excecao.valor_referencia IS
  'So no tipo pedido_minimo: valor do orcamento quando a excecao foi pedida. A aprovacao vale desse valor para cima.';

CREATE UNIQUE INDEX IF NOT EXISTS comercial_excecao_minimo_uma_pendente
  ON public.comercial_excecao (referencia_id)
  WHERE tipo = 'pedido_minimo' AND COALESCE(decisao, 'pendente') = 'pendente';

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
    IF (NEW.tipo, NEW.referencia_id, NEW.valor_referencia, NEW.solicitado_por)
       IS DISTINCT FROM (OLD.tipo, OLD.referencia_id, OLD.valor_referencia, OLD.solicitado_por)
       AND 'pedido_minimo' IN (OLD.tipo, NEW.tipo) THEN
      RAISE EXCEPTION '[EXCECAO_NAO_MUDA] A excecao vale para o orcamento e o valor em que foi pedida.'
        USING ERRCODE = 'check_violation';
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
  IF COALESCE(v_q.status, 'draft') <> 'draft' THEN
    RAISE EXCEPTION '[ORCAMENTO_FORA_DE_FASE] A excecao de pedido minimo e pedida antes do envio.'
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.valor_referencia := COALESCE(v_q.total_value, 0);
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
BEGIN
  SELECT COALESCE(NULLIF(btrim(q.quote_number), ''), q.title) || ' (R$ '
         || replace(to_char(NEW.valor_referencia, 'FM999999999990.00'), '.', ',') || ')'
    INTO v_texto
    FROM public.quotes q WHERE q.id = NEW.referencia_id;

  IF TG_OP = 'INSERT' THEN
    -- Avisa o Coordenador Comercial; enquanto ninguem tiver o papel, avisa a gestao.
    INSERT INTO public.notifications
      (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    SELECT DISTINCT r.user_id, 'excecao_pedido_minimo', 'Orcamento abaixo do minimo aguardando decisao',
           v_texto || ': ' || btrim(NEW.motivo),
           'approval', 'high', '/admin/regras-do-orcamento', 'Decidir',
           jsonb_build_object('quote_id', NEW.referencia_id, 'excecao_id', NEW.id)
      FROM public.user_roles r
     WHERE r.user_id IS DISTINCT FROM NEW.solicitado_por
       AND (r.role::text = 'coordenador_comercial'
            OR (r.role::text IN ('admin', 'manager')
                AND NOT EXISTS (SELECT 1 FROM public.user_roles c
                                 WHERE c.role::text = 'coordenador_comercial'
                                   AND c.user_id IS DISTINCT FROM NEW.solicitado_por)));
  ELSIF NEW.decisao IS DISTINCT FROM OLD.decisao
        AND NEW.decisao IN ('aprovada', 'recusada')
        AND NEW.solicitado_por IS NOT NULL THEN
    INSERT INTO public.notifications
      (user_id, type, title, message, category, priority, action_url, action_label, metadata)
    VALUES (NEW.solicitado_por, 'excecao_pedido_minimo',
            CASE NEW.decisao WHEN 'aprovada' THEN 'Pode enviar: excecao de pedido minimo aprovada'
                             ELSE 'Excecao de pedido minimo recusada' END,
            v_texto || COALESCE(': ' || NULLIF(btrim(NEW.observacao), ''), ''),
            'approval', 'high', '/orcamentos?orcamento=' || NEW.referencia_id, 'Abrir orcamento',
            jsonb_build_object('quote_id', NEW.referencia_id, 'excecao_id', NEW.id));
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_excecao_minimo_avisa ON public.comercial_excecao;
CREATE TRIGGER trg_comercial_excecao_minimo_avisa
  AFTER INSERT OR UPDATE OF decisao ON public.comercial_excecao
  FOR EACH ROW WHEN (NEW.tipo = 'pedido_minimo')
  EXECUTE FUNCTION private.tg_excecao_pedido_minimo_avisa();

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

CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
     AND COALESCE(NEW.total_value, 0) < v_param.pedido_minimo
     AND NOT private.pedido_minimo_liberado(NEW.id, NEW.total_value) THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, so com excecao aprovada pelo Coordenador Comercial.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q         public.quotes%ROWTYPE;
  v_param     record;
  v_abaixo    boolean;
  v_bloqueado boolean;
  v_teto      date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_abaixo := COALESCE(v_q.currency, 'BRL') = 'BRL'
              AND COALESCE(v_q.total_value, 0) < v_param.pedido_minimo;
  v_bloqueado := v_q.status = 'draft' AND v_abaixo
                 AND v_param.pedido_minimo_modo = 'bloquear'
                 AND NOT private.pedido_minimo_liberado(p_quote_id, v_q.total_value);

  IF v_q.status = 'draft' AND NOT v_bloqueado THEN
    v_teto := (now() AT TIME ZONE 'America/Sao_Paulo')::date + v_param.validade_dias;
    IF v_q.valid_until IS NULL OR v_q.valid_until > v_teto THEN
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

INSERT INTO public.comercial_parametro_orcamento (validade_dias, pedido_minimo, pedido_minimo_modo, motivo)
SELECT p.validade_dias, p.pedido_minimo, 'bloquear',
       'Abaixo do minimo so com excecao aprovada pelo Coordenador Comercial (26/12/2026)'
  FROM (SELECT * FROM public.comercial_parametro_orcamento ORDER BY id DESC LIMIT 1) p
 WHERE p.pedido_minimo_modo = 'avisar' AND p.criado_por IS NULL;

REVOKE ALL ON FUNCTION private.tg_excecao_pedido_minimo_confere() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_excecao_pedido_minimo_avisa() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_minimo_liberado(uuid, numeric) FROM PUBLIC, anon, authenticated;

COMMIT;
