-- Validade da proposta e pedido minimo, com parametro em tela.
-- types-drift: pre-migration
--
-- Decisoes do dono:
--   * 14 e 15/12/2026: proposta vale 7 dias CORRIDOS para tudo; o vendedor pode
--     reduzir para forcar o fechamento, nunca aumentar.
--   * 15/12/2026: pedido minimo de R$ 3.500,00, valor alteravel em tela. O que
--     acontece abaixo do minimo o dono ainda nao confirmou: nasce como AVISO, e a
--     mesma tela troca para BLOQUEIO sem novo deploy.
--
-- 1. comercial_parametro_orcamento: cada gravacao e uma linha nova (a ultima
--    vale), entao o historico de quem mudou o que nasce pronto. Sem UPDATE/DELETE.
-- 2. Gatilho em quotes: ao sair do rascunho sem validade, grava o padrao; validade
--    acima do teto e recusada para gente logada. Na sincronizacao do Gifts
--    (service_role) o prazo maior e APARADO para o teto, porque recusar ali
--    perderia o orcamento inteiro.
-- 3. Gatilho em quotes: com o modo em 'bloquear', orcamento em reais abaixo do
--    minimo nao sai do rascunho.
-- 4. orcamento_preparar_envio: usada pela edge send-quote-to-client ANTES de mandar
--    o e-mail, para a validade ir escrita na mensagem e o bloqueio valer ali.
--
-- Nenhum orcamento existente e alterado.
--
-- Rollback:
--   DROP TRIGGER IF EXISTS trg_quotes_validade_da_proposta ON public.quotes;
--   DROP TRIGGER IF EXISTS trg_quotes_pedido_minimo ON public.quotes;
--   DROP FUNCTION IF EXISTS private.tg_quotes_validade_da_proposta(), private.tg_quotes_pedido_minimo(),
--     public.orcamento_preparar_envio(uuid), public.comercial_parametro_orcamento_definir(integer, numeric, text, text),
--     public.comercial_parametro_orcamento_vigente();
--   (a tabela pode ficar: guarda o historico do parametro)

CREATE TABLE IF NOT EXISTS public.comercial_parametro_orcamento (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Teto de 7 e a decisao do dono; a tela so consegue encurtar o padrao.
  validade_dias integer NOT NULL,
  pedido_minimo numeric(15,2) NOT NULL,
  pedido_minimo_modo text NOT NULL,
  motivo text,
  criado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT comercial_parametro_orcamento_validade_check CHECK (validade_dias BETWEEN 1 AND 7),
  CONSTRAINT comercial_parametro_orcamento_minimo_check CHECK (pedido_minimo >= 0),
  CONSTRAINT comercial_parametro_orcamento_modo_check CHECK (pedido_minimo_modo IN ('avisar', 'bloquear'))
);

COMMENT ON TABLE public.comercial_parametro_orcamento IS
  'Validade padrao/maxima da proposta e pedido minimo. So cresce: a ultima linha vale e as anteriores sao o historico.';

CREATE INDEX IF NOT EXISTS comercial_parametro_orcamento_criado_por_idx
  ON public.comercial_parametro_orcamento (criado_por);

ALTER TABLE public.comercial_parametro_orcamento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.comercial_parametro_orcamento FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.comercial_parametro_orcamento TO authenticated, service_role;

DROP POLICY IF EXISTS comercial_parametro_orcamento_select ON public.comercial_parametro_orcamento;
CREATE POLICY comercial_parametro_orcamento_select ON public.comercial_parametro_orcamento
  FOR SELECT TO authenticated USING (public.pode_aprovar_comercial());

INSERT INTO public.comercial_parametro_orcamento (validade_dias, pedido_minimo, pedido_minimo_modo, motivo)
SELECT 7, 3500, 'avisar', 'Decisao do dono (14 e 15/12/2026)'
 WHERE NOT EXISTS (SELECT 1 FROM public.comercial_parametro_orcamento);

-- Leitura do que vale hoje: qualquer pessoa logada (o vendedor precisa saber).
CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_vigente()
RETURNS TABLE (validade_dias integer, pedido_minimo numeric, pedido_minimo_modo text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.validade_dias, p.pedido_minimo, p.pedido_minimo_modo
    FROM public.comercial_parametro_orcamento p
   ORDER BY p.id DESC
   LIMIT 1
$$;

COMMENT ON FUNCTION public.comercial_parametro_orcamento_vigente() IS
  'Validade da proposta (dias corridos) e pedido minimo que valem agora.';

CREATE OR REPLACE FUNCTION public.comercial_parametro_orcamento_definir(
  p_validade_dias integer,
  p_pedido_minimo numeric,
  p_pedido_minimo_modo text,
  p_motivo text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.comercial_parametro_orcamento
    (validade_dias, pedido_minimo, pedido_minimo_modo, motivo, criado_por)
  VALUES (p_validade_dias, p_pedido_minimo, p_pedido_minimo_modo,
          NULLIF(btrim(COALESCE(p_motivo, '')), ''), auth.uid());
END;
$$;

COMMENT ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text) IS
  'Coordenador Comercial ou gestao grava novo parametro; o anterior fica no historico.';

-- ------------------------------------------------------------------ validade
CREATE OR REPLACE FUNCTION private.tg_quotes_validade_da_proposta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c_fuso  constant text := 'America/Sao_Paulo';
  v_hoje  date := (now() AT TIME ZONE c_fuso)::date;
  v_dias  integer;
  v_base  date := v_hoje;
  v_teto  date;
BEGIN
  IF NEW.status IS NULL OR NEW.status NOT IN ('draft', 'sent') THEN
    RETURN NEW;
  END IF;
  -- Editar outro campo de orcamento antigo nao mexe na validade dele.
  IF TG_OP = 'UPDATE'
     AND NEW.valid_until IS NOT DISTINCT FROM OLD.valid_until
     AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT p.validade_dias INTO v_dias FROM public.comercial_parametro_orcamento_vigente() p;
  v_dias := COALESCE(v_dias, 7);

  -- O prazo corre do envio. Ja enviado: vale a data de envio que estava gravada,
  -- para que reenviar ou sincronizar de novo nao empurre o prazo.
  IF NEW.status = 'sent' THEN
    IF TG_OP = 'UPDATE' AND OLD.status = 'sent' THEN
      v_base := COALESCE((OLD.sent_at AT TIME ZONE c_fuso)::date, v_hoje);
    END IF;
    v_base := LEAST(v_base, v_hoje);
  END IF;
  v_teto := v_base + v_dias;

  IF NEW.valid_until IS NULL THEN
    -- Rascunho fica sem data: os dias so comecam a contar no envio.
    IF NEW.status = 'sent' THEN
      NEW.valid_until := v_teto;
    END IF;
  ELSIF NEW.valid_until > v_teto THEN
    IF auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION '[VALIDADE_ACIMA_DO_MAXIMO] A proposta vale no maximo % dias corridos (ate %).',
        v_dias, to_char(v_teto, 'DD/MM/YYYY')
        USING ERRCODE = 'check_violation';
    END IF;
    NEW.valid_until := v_teto;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotes_validade_da_proposta ON public.quotes;
CREATE TRIGGER trg_quotes_validade_da_proposta
  BEFORE INSERT OR UPDATE OF valid_until, status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_validade_da_proposta();

-- ------------------------------------------------------------------ pedido minimo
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
     AND COALESCE(NEW.total_value, 0) < v_param.pedido_minimo THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotes_pedido_minimo ON public.quotes;
CREATE TRIGGER trg_quotes_pedido_minimo
  BEFORE INSERT OR UPDATE OF status, total_value ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_pedido_minimo();

-- ------------------------------------------------------------------ envio pela edge
CREATE OR REPLACE FUNCTION public.orcamento_preparar_envio(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q      public.quotes%ROWTYPE;
  v_param  record;
  v_abaixo boolean;
  v_teto   date;
BEGIN
  SELECT * INTO v_q FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  v_abaixo := COALESCE(v_q.currency, 'BRL') = 'BRL'
              AND COALESCE(v_q.total_value, 0) < v_param.pedido_minimo;

  IF v_q.status = 'draft' AND NOT (v_abaixo AND v_param.pedido_minimo_modo = 'bloquear') THEN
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
    'bloqueado', v_q.status = 'draft' AND v_abaixo AND v_param.pedido_minimo_modo = 'bloquear'
  );
END;
$$;

COMMENT ON FUNCTION public.orcamento_preparar_envio(uuid) IS
  'Chamada pela edge send-quote-to-client antes do e-mail: grava a validade padrao e diz se o pedido minimo barra o envio.';

REVOKE ALL ON FUNCTION public.comercial_parametro_orcamento_vigente() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.orcamento_preparar_envio(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_validade_da_proposta() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_pedido_minimo() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.comercial_parametro_orcamento_vigente() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.orcamento_preparar_envio(uuid) TO service_role;
