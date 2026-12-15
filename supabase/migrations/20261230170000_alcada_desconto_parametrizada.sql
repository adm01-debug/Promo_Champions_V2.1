-- TAREFA do coordenador (14/12 20:42, 20:44 e 20:45) - ALCADA DE DESCONTO.
-- types-drift: pre-migration (types.ts ja declara comercial_alcada_* e a RPC nova).
--
-- Regra do Joaquim:
--   * o vendedor concede sozinho ate a alcada vigente (padrao do dono: 10%);
--   * o Coordenador Comercial altera o padrao geral e abre excecao POR VENDEDOR
--     e por periodo (vigencia);
--   * acima da alcada o orcamento TRAVA e vira pedido de aprovacao ao Coordenador
--     Comercial, com prazo de 2 horas uteis;
--   * a aprovacao nao tem teto e nao tem segundo nivel;
--   * cada aprovacao/recusa fica registrada sem possibilidade de apagar (quem,
--     quando, percentual pedido e concedido, orcamento, motivo e a margem vista);
--   * a tela de aprovacao mostra a margem e destaca quando a venda fica abaixo de
--     2x o custo. O custo e do Gifts (dono do produto) e chega aqui pelo pedido -
--     o Champions nao guarda custo nem cria copia propria;
--   * o vendedor continua sem ver custo nem margem.
--
-- Reaproveita a fila que ja existe (approval_workflows / approval_requests /
-- approval_decisions e decide_approval_request) em vez de criar uma segunda fila:
-- aqui so entram as colunas de desconto e as RPCs da alcada.
--
-- Nada e apagado: a alcada nunca e excluida (encerra-se a vigencia) e o historico
-- e uma tabela append-only alimentada por gatilho.

-- ---------------------------------------------------------------------------
-- 1. Quem aprova: coordenador comercial (papel criado em 20261230150000).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_coordenador_comercial()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'coordenador_comercial'::public.app_role
  )
$$;

COMMENT ON FUNCTION public.is_coordenador_comercial() IS
  'Decisao 14/12/2026: o Coordenador Comercial aprova desconto acima da alcada do vendedor sem teto.';

CREATE OR REPLACE FUNCTION public.pode_aprovar_comercial()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_admin_or_manager() OR public.is_coordenador_comercial()
$$;

-- O unico defeito da fila existente era o papel exigido. Reescrita identica,
-- trocando a guarda por pode_aprovar_comercial().
CREATE OR REPLACE FUNCTION public.decide_approval_request(
  p_request_id uuid,
  p_decision text,
  p_comments text DEFAULT NULL
)
RETURNS public.approval_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request public.approval_requests;
  v_workflow public.approval_workflows;
  v_approved_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'invalid_decision: %', p_decision;
  END IF;

  SELECT * INTO v_request
  FROM public.approval_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_request.id IS NULL THEN
    RAISE EXCEPTION 'request_not_found';
  END IF;

  IF v_request.status = 'pending'
     AND v_request.expires_at IS NOT NULL
     AND v_request.expires_at < now() THEN
    UPDATE public.approval_requests
    SET status = 'expired', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'request_not_pending: %', v_request.status;
  END IF;

  SELECT * INTO v_workflow
  FROM public.approval_workflows
  WHERE id = v_request.workflow_id;

  IF v_workflow.id IS NULL THEN
    RAISE EXCEPTION 'workflow_not_found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.approval_decisions
    WHERE request_id = p_request_id AND approver_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'already_decided';
  END IF;

  INSERT INTO public.approval_decisions (request_id, approver_id, decision, comments, level)
  VALUES (p_request_id, auth.uid(), p_decision, p_comments, v_request.current_level);

  IF p_decision = 'rejected' THEN
    UPDATE public.approval_requests
    SET status = 'rejected', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
    RETURN v_request;
  END IF;

  SELECT count(*) INTO v_approved_count
  FROM public.approval_decisions
  WHERE request_id = p_request_id
    AND decision = 'approved'
    AND level = v_request.current_level;

  IF v_approved_count >= v_workflow.required_approvers THEN
    UPDATE public.approval_requests
    SET status = 'approved', resolved_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_request;
  END IF;

  RETURN v_request;
END;
$$;

REVOKE ALL ON FUNCTION public.is_coordenador_comercial() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pode_aprovar_comercial() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.decide_approval_request(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_coordenador_comercial() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.pode_aprovar_comercial() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.decide_approval_request(uuid, text, text) TO authenticated, service_role;
-- ---------------------------------------------------------------------------
-- 2. Parametro: alcada geral e excecao por vendedor, com vigencia.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.comercial_alcada_desconto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- NULL = padrao geral da empresa; preenchido = excecao daquele vendedor.
  -- RESTRICT: excluir vendedor nao pode apagar a excecao de alcada dele em silencio.
    salesperson_id uuid REFERENCES public.salespeople(id) ON DELETE RESTRICT,
  percentual numeric(5,2) NOT NULL CHECK (percentual >= 0 AND percentual <= 100),
  vigencia_inicio date NOT NULL DEFAULT CURRENT_DATE,
  vigencia_fim date,
  motivo text,
  criado_por uuid REFERENCES auth.users(id),
  criado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT comercial_alcada_desconto_vigencia_valida
    CHECK (vigencia_fim IS NULL OR vigencia_fim >= vigencia_inicio)
);

COMMENT ON TABLE public.comercial_alcada_desconto IS
  'Decisao 14/12/2026: alcada de desconto do vendedor. salesperson_id NULL = padrao geral. Nunca se exclui: encerra-se a vigencia.';
COMMENT ON COLUMN public.comercial_alcada_desconto.percentual IS
  'Percentual maximo que o vendedor concede sozinho. Acima disso o orcamento trava e pede aprovacao ao Coordenador Comercial.';

-- No maximo uma linha aberta por escopo (geral ou um vendedor).
CREATE UNIQUE INDEX IF NOT EXISTS comercial_alcada_desconto_uma_aberta
  ON public.comercial_alcada_desconto (COALESCE(salesperson_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE vigencia_fim IS NULL;

CREATE INDEX IF NOT EXISTS comercial_alcada_desconto_vendedor_idx
  ON public.comercial_alcada_desconto (salesperson_id, vigencia_inicio DESC);

-- Periodos do mesmo escopo nao podem se sobrepor: seria ambiguo qual vale.
CREATE OR REPLACE FUNCTION public.comercial_alcada_desconto_checa_sobreposicao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.comercial_alcada_desconto a
    WHERE a.id <> NEW.id
      AND a.salesperson_id IS NOT DISTINCT FROM NEW.salesperson_id
      AND daterange(a.vigencia_inicio, COALESCE(a.vigencia_fim, 'infinity'::date), '[]')
          && daterange(NEW.vigencia_inicio, COALESCE(NEW.vigencia_fim, 'infinity'::date), '[]')
  ) THEN
    RAISE EXCEPTION 'alcada_vigencia_sobreposta' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS comercial_alcada_desconto_sobreposicao ON public.comercial_alcada_desconto;
CREATE TRIGGER comercial_alcada_desconto_sobreposicao
  BEFORE INSERT OR UPDATE ON public.comercial_alcada_desconto
  FOR EACH ROW EXECUTE FUNCTION public.comercial_alcada_desconto_checa_sobreposicao();

-- Historico: so acrescimo, escrito por gatilho (ninguem insere nem apaga a mao).
CREATE TABLE IF NOT EXISTS public.comercial_alcada_desconto_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alcada_id uuid NOT NULL,
  acao text NOT NULL CHECK (acao IN ('criada', 'alterada', 'encerrada', 'exclusao_recusada')),
  salesperson_id uuid,
  percentual numeric(5,2),
  percentual_anterior numeric(5,2),
  vigencia_inicio date,
  vigencia_fim date,
  motivo text,
  ator_id uuid,
  registrado_em timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.comercial_alcada_desconto_historico IS
  'Append-only: gatilho registra quem mudou o que na alcada de desconto. Sem UPDATE/DELETE.';

CREATE INDEX IF NOT EXISTS comercial_alcada_desconto_hist_alcada_idx
  ON public.comercial_alcada_desconto_historico (alcada_id, registrado_em DESC);

CREATE OR REPLACE FUNCTION public.comercial_alcada_desconto_registra()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_acao text;
  v_anterior numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_acao := 'criada';
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.vigencia_fim IS NOT NULL AND OLD.vigencia_fim IS NULL THEN
      v_acao := 'encerrada';
    ELSE
      v_acao := 'alterada';
    END IF;
    v_anterior := OLD.percentual;
  ELSE
    RAISE EXCEPTION 'alcada_nao_exclui: encerre a vigencia em vez de excluir' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.comercial_alcada_desconto_historico (
    alcada_id, acao, salesperson_id, percentual, percentual_anterior,
    vigencia_inicio, vigencia_fim, motivo, ator_id
  ) VALUES (
    NEW.id, v_acao, NEW.salesperson_id, NEW.percentual, v_anterior,
    NEW.vigencia_inicio, NEW.vigencia_fim, NEW.motivo,
    COALESCE(auth.uid(), NEW.criado_por)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS comercial_alcada_desconto_registra ON public.comercial_alcada_desconto;
CREATE TRIGGER comercial_alcada_desconto_registra
  AFTER INSERT OR UPDATE OR DELETE ON public.comercial_alcada_desconto
  FOR EACH ROW EXECUTE FUNCTION public.comercial_alcada_desconto_registra();

ALTER TABLE public.comercial_alcada_desconto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comercial_alcada_desconto_historico ENABLE ROW LEVEL SECURITY;

-- O vendedor precisa saber a propria alcada (o Gifts le a cada orcamento).
DROP POLICY IF EXISTS "Alcada vigente e legivel" ON public.comercial_alcada_desconto;
CREATE POLICY "Alcada vigente e legivel" ON public.comercial_alcada_desconto
  FOR SELECT TO authenticated USING (true);

-- Escrita so pelas RPCs (SECURITY DEFINER); nenhuma policy de INSERT/UPDATE/DELETE.
DROP POLICY IF EXISTS "Historico da alcada so para quem aprova" ON public.comercial_alcada_desconto_historico;
CREATE POLICY "Historico da alcada so para quem aprova" ON public.comercial_alcada_desconto_historico
  FOR SELECT TO authenticated USING (public.pode_aprovar_comercial());

REVOKE ALL ON TABLE public.comercial_alcada_desconto FROM anon;
REVOKE ALL ON TABLE public.comercial_alcada_desconto_historico FROM anon;
GRANT SELECT ON TABLE public.comercial_alcada_desconto TO authenticated, service_role;
GRANT SELECT ON TABLE public.comercial_alcada_desconto_historico TO authenticated, service_role;
-- ---------------------------------------------------------------------------
-- 3. Leitura da alcada vigente (porta usada pelo Gifts e pelo proprio Champions).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_alcada_vigente(p_salesperson_id uuid DEFAULT NULL)
RETURNS TABLE (
  percentual numeric,
  origem text,
  alcada_id uuid,
  vigencia_inicio date,
  vigencia_fim date
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_linha public.comercial_alcada_desconto;
BEGIN
  IF p_salesperson_id IS NOT NULL THEN
    SELECT * INTO v_linha
    FROM public.comercial_alcada_desconto a
    WHERE a.salesperson_id = p_salesperson_id
      AND a.vigencia_inicio <= CURRENT_DATE
      AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)
    ORDER BY a.vigencia_inicio DESC
    LIMIT 1;

    IF v_linha.id IS NOT NULL THEN
      RETURN QUERY SELECT v_linha.percentual, 'vendedor'::text, v_linha.id,
                          v_linha.vigencia_inicio, v_linha.vigencia_fim;
      RETURN;
    END IF;
  END IF;

  SELECT * INTO v_linha
  FROM public.comercial_alcada_desconto a
  WHERE a.salesperson_id IS NULL
    AND a.vigencia_inicio <= CURRENT_DATE
    AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)
  ORDER BY a.vigencia_inicio DESC
  LIMIT 1;

  IF v_linha.id IS NOT NULL THEN
    RETURN QUERY SELECT v_linha.percentual, 'geral'::text, v_linha.id,
                        v_linha.vigencia_inicio, v_linha.vigencia_fim;
    RETURN;
  END IF;

  -- Padrao do dono (14/12/2026) enquanto o Coordenador Comercial nao gravar nada.
  RETURN QUERY SELECT 10.00::numeric, 'padrao'::text, NULL::uuid, NULL::date, NULL::date;
END;
$$;

COMMENT ON FUNCTION public.comercial_alcada_vigente(uuid) IS
  'Alcada vigente hoje: excecao do vendedor, senao o padrao geral, senao 10% (padrao do dono).';

-- ---------------------------------------------------------------------------
-- 4. Gestao do parametro (so admin/manager/coordenador comercial).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_alcada_definir(
  p_percentual numeric,
  p_salesperson_id uuid DEFAULT NULL,
  p_vigencia_inicio date DEFAULT CURRENT_DATE,
  p_vigencia_fim date DEFAULT NULL,
  p_motivo text DEFAULT NULL
)
RETURNS public.comercial_alcada_desconto
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_linha public.comercial_alcada_desconto;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  IF p_percentual IS NULL OR p_percentual < 0 OR p_percentual > 100 THEN
    RAISE EXCEPTION 'percentual_invalido: %', p_percentual USING ERRCODE = 'check_violation';
  END IF;

  -- Encerra a linha aberta do mesmo escopo no dia anterior ao inicio da nova,
  -- para nao criar sobreposicao. Historico guarda a troca.
  UPDATE public.comercial_alcada_desconto a
  SET vigencia_fim = GREATEST(p_vigencia_inicio - 1, a.vigencia_inicio)
  WHERE a.vigencia_fim IS NULL
    AND a.salesperson_id IS NOT DISTINCT FROM p_salesperson_id
    AND a.vigencia_inicio < p_vigencia_inicio;

  INSERT INTO public.comercial_alcada_desconto (
    salesperson_id, percentual, vigencia_inicio, vigencia_fim, motivo, criado_por
  ) VALUES (
    p_salesperson_id, p_percentual, p_vigencia_inicio, p_vigencia_fim, p_motivo, auth.uid()
  )
  RETURNING * INTO v_linha;

  RETURN v_linha;
END;
$$;

CREATE OR REPLACE FUNCTION public.comercial_alcada_listar()
RETURNS TABLE (
  id uuid,
  salesperson_id uuid,
  vendedor text,
  percentual numeric,
  vigencia_inicio date,
  vigencia_fim date,
  motivo text,
  criado_em timestamptz,
  vigente boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT a.id,
         a.salesperson_id,
         COALESCE(s.name, 'Padrao geral') AS vendedor,
         a.percentual,
         a.vigencia_inicio,
         a.vigencia_fim,
         a.motivo,
         a.criado_em,
         (a.vigencia_inicio <= CURRENT_DATE
          AND (a.vigencia_fim IS NULL OR a.vigencia_fim >= CURRENT_DATE)) AS vigente
  FROM public.comercial_alcada_desconto a
  LEFT JOIN public.salespeople s ON s.id = a.salesperson_id
  ORDER BY a.salesperson_id NULLS FIRST, a.vigencia_inicio DESC
$$;

CREATE OR REPLACE FUNCTION public.comercial_alcada_historico(p_limite integer DEFAULT 50)
RETURNS TABLE (
  id uuid,
  alcada_id uuid,
  acao text,
  vendedor text,
  percentual numeric,
  percentual_anterior numeric,
  vigencia_inicio date,
  vigencia_fim date,
  motivo text,
  ator text,
  registrado_em timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT h.id,
         h.alcada_id,
         h.acao,
         COALESCE(s.name, 'Padrao geral') AS vendedor,
         h.percentual,
         h.percentual_anterior,
         h.vigencia_inicio,
         h.vigencia_fim,
         h.motivo,
         COALESCE(u.email, h.ator_id::text) AS ator,
         h.registrado_em
  FROM public.comercial_alcada_desconto_historico h
  LEFT JOIN public.salespeople s ON s.id = h.salesperson_id
  LEFT JOIN auth.users u ON u.id = h.ator_id
  ORDER BY h.registrado_em DESC
  LIMIT LEAST(COALESCE(p_limite, 50), 500);
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Prazo de 2 horas uteis (regra 7 do manual do dono).
--    Sem depender do calendario de feriados: aqui o que importa e nao vencer de
--    madrugada nem no fim de semana.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_horas_uteis_somar(
  p_base timestamptz,
  p_horas numeric
)
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_restante numeric := GREATEST(COALESCE(p_horas, 0), 0);
  v_atual timestamptz := COALESCE(p_base, now());
  v_local timestamp;
  v_dow integer;
  v_abre time := time '08:00';
  v_fecha time := time '18:00';
  v_disponivel numeric;
BEGIN
  IF v_restante = 0 THEN
    RETURN v_atual;
  END IF;

  v_local := v_atual AT TIME ZONE 'America/Sao_Paulo';

  LOOP
    v_dow := EXTRACT(ISODOW FROM v_local)::integer;

    IF v_dow >= 6 THEN
      v_local := (v_local::date + (8 - v_dow)) + v_abre;
      CONTINUE;
    END IF;

    IF v_local::time >= v_fecha THEN
      v_local := (v_local::date + 1) + v_abre;
      CONTINUE;
    END IF;

    IF v_local::time < v_abre THEN
      v_local := v_local::date + v_abre;
    END IF;

    v_disponivel := EXTRACT(EPOCH FROM (v_fecha - v_local::time)) / 3600.0;

    IF v_restante <= v_disponivel THEN
      v_local := v_local + make_interval(secs => (v_restante * 3600)::double precision);
      RETURN v_local AT TIME ZONE 'America/Sao_Paulo';
    END IF;

    v_restante := v_restante - v_disponivel;
    v_local := (v_local::date + 1) + v_abre;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION public.comercial_horas_uteis_somar(timestamptz, numeric) IS
  'Soma horas dentro do expediente seg-sex 08:00-18:00 (America/Sao_Paulo). Usada no prazo de 2h uteis da aprovacao de desconto.';
-- ---------------------------------------------------------------------------
-- 6. Colunas de desconto na fila existente (approval_requests).
-- ---------------------------------------------------------------------------
ALTER TABLE public.approval_requests
  ADD COLUMN IF NOT EXISTS quote_id uuid REFERENCES public.quotes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS percentual_pedido numeric(5,2),
  ADD COLUMN IF NOT EXISTS percentual_concedido numeric(5,2),
  ADD COLUMN IF NOT EXISTS alcada_percentual numeric(5,2),
  ADD COLUMN IF NOT EXISTS alcada_origem text,
  ADD COLUMN IF NOT EXISTS custo_total numeric(15,2),
  ADD COLUMN IF NOT EXISTS margem_valor numeric(15,2),
  ADD COLUMN IF NOT EXISTS margem_percentual numeric(7,2),
  ADD COLUMN IF NOT EXISTS abaixo_de_2x_custo boolean;

COMMENT ON COLUMN public.approval_requests.alcada_percentual IS
  'Alcada do vendedor no momento do pedido - congela o parametro usado na decisao.';
COMMENT ON COLUMN public.approval_requests.abaixo_de_2x_custo IS
  'Aviso (nao bloqueio) exibido ao Coordenador Comercial: venda abaixo de 2x o custo informado pelo Gifts.';

CREATE INDEX IF NOT EXISTS approval_requests_quote_idx
  ON public.approval_requests (quote_id, status);

-- O coordenador comercial precisa ver a fila (antes so admin/manager/dono).
DROP POLICY IF EXISTS "Coordenador comercial ve a fila de aprovacao" ON public.approval_requests;
CREATE POLICY "Coordenador comercial ve a fila de aprovacao" ON public.approval_requests
  FOR SELECT TO authenticated USING (public.pode_aprovar_comercial());

-- ---------------------------------------------------------------------------
-- 7. Workflow de desconto (a fila exige workflow_id NOT NULL). Um so, ativo.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_desconto_workflow_id()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id uuid;
BEGIN
  SELECT id INTO v_id
  FROM public.approval_workflows
  WHERE workflow_type = 'discount' AND is_active = true
  ORDER BY created_at
  LIMIT 1;

  IF v_id IS NULL THEN
    INSERT INTO public.approval_workflows (
      name, workflow_type, description, required_approvers, is_active, created_by
    ) VALUES (
      'Desconto acima da alcada do vendedor',
      'discount',
      'Decisao 14/12/2026: aprovacao do Coordenador Comercial, sem teto e sem segundo nivel, prazo de 2h uteis.',
      1,
      true,
      auth.uid()
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Valor do orcamento (subtotal quando existir; senao itens; senao total).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_orcamento_valor(p_quote_id uuid)
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    NULLIF((SELECT q.subtotal FROM public.quotes q WHERE q.id = p_quote_id), 0),
    NULLIF((SELECT SUM(qi.total_price) FROM public.quote_items qi WHERE qi.quote_id = p_quote_id), 0),
    (SELECT q.total_value FROM public.quotes q WHERE q.id = p_quote_id),
    0
  )
$$;

-- ---------------------------------------------------------------------------
-- 9. Avaliacao: quanto o desconto excede a alcada e como fica a margem.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_desconto_avaliar(
  p_quote_id uuid,
  p_percentual numeric,
  p_custo_total numeric DEFAULT NULL,
  p_valor_original numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_quote public.quotes;
  v_alcada record;
  v_valor numeric;
  v_desconto numeric;
  v_liquido numeric;
  v_margem_valor numeric;
  v_margem_pct numeric;
  v_abaixo boolean;
BEGIN
  IF p_percentual IS NULL OR p_percentual < 0 OR p_percentual > 100 THEN
    RAISE EXCEPTION 'percentual_invalido: %', p_percentual USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id;
  IF v_quote.id IS NULL THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado: %', p_quote_id USING ERRCODE = 'no_data_found';
  END IF;

  SELECT * INTO v_alcada FROM public.comercial_alcada_vigente(v_quote.created_by);

  v_valor := COALESCE(NULLIF(p_valor_original, 0), public.comercial_orcamento_valor(p_quote_id));
  v_desconto := ROUND(v_valor * p_percentual / 100.0, 2);
  v_liquido := GREATEST(v_valor - v_desconto, 0);

  IF p_custo_total IS NOT NULL AND p_custo_total > 0 THEN
    v_margem_valor := ROUND(v_liquido - p_custo_total, 2);
    v_margem_pct := ROUND(v_margem_valor / NULLIF(v_liquido, 0) * 100.0, 2);
    v_abaixo := v_liquido < (2 * p_custo_total);
  END IF;

  RETURN jsonb_build_object(
    'quote_id', p_quote_id,
    'vendedor_id', v_quote.created_by,
    'alcada_percentual', v_alcada.percentual,
    'alcada_origem', v_alcada.origem,
    'alcada_id', v_alcada.alcada_id,
    'percentual', p_percentual,
    'valor_original', v_valor,
    'valor_desconto', v_desconto,
    'valor_liquido', v_liquido,
    'dentro_da_alcada', p_percentual <= v_alcada.percentual,
    'precisa_aprovacao', p_percentual > v_alcada.percentual,
    'excede_em', GREATEST(p_percentual - v_alcada.percentual, 0),
    'custo_total', p_custo_total,
    'margem_valor', v_margem_valor,
    'margem_percentual', v_margem_pct,
    'abaixo_de_2x_custo', COALESCE(v_abaixo, false),
    'custo_disponivel', p_custo_total IS NOT NULL AND p_custo_total > 0
  );
END;
$$;

COMMENT ON FUNCTION public.comercial_desconto_avaliar(uuid, numeric, numeric, numeric) IS
  'Diz se o desconto cabe na alcada do vendedor e devolve a margem (custo vem do Gifts por parametro).';
-- ---------------------------------------------------------------------------
-- 10. Pedido de aprovacao: criado quando passa da alcada; prazo de 2h uteis.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_desconto_solicitar(
  p_quote_id uuid,
  p_percentual numeric,
  p_justificativa text DEFAULT NULL,
  p_custo_total numeric DEFAULT NULL,
  p_valor_original numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_quote public.quotes;
  v_avaliacao jsonb;
  v_pendente public.approval_requests;
  v_request public.approval_requests;
  v_workflow uuid;
  v_valor numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id;
  IF v_quote.id IS NULL THEN
    RAISE EXCEPTION 'orcamento_nao_encontrado: %', p_quote_id USING ERRCODE = 'no_data_found';
  END IF;

  IF NOT (public.pode_aprovar_comercial()
          OR v_quote.created_by = public.get_current_salesperson_id()) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  v_avaliacao := public.comercial_desconto_avaliar(p_quote_id, p_percentual, p_custo_total, p_valor_original);

  IF (v_avaliacao ->> 'dentro_da_alcada')::boolean THEN
    RETURN jsonb_build_object('status', 'dentro_da_alcada') || v_avaliacao;
  END IF;

  SELECT * INTO v_pendente
  FROM public.approval_requests
  WHERE quote_id = p_quote_id AND status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_pendente.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'status', 'pendente',
      'request_id', v_pendente.id,
      'expires_at', v_pendente.expires_at
    ) || v_avaliacao;
  END IF;

  v_valor := (v_avaliacao ->> 'valor_original')::numeric;
  v_workflow := public.comercial_desconto_workflow_id();

  INSERT INTO public.approval_requests (
    workflow_id, requester_id, deal_id, deal_name,
    requested_value, original_value, discount_percentage, justification,
    status, expires_at,
    quote_id, percentual_pedido, alcada_percentual, alcada_origem,
    custo_total, margem_valor, margem_percentual, abaixo_de_2x_custo
  ) VALUES (
    v_workflow, v_uid, v_quote.sale_id, v_quote.title,
    (v_avaliacao ->> 'valor_liquido')::numeric,
    v_valor,
    p_percentual,
    p_justificativa,
    'pending',
    public.comercial_horas_uteis_somar(now(), 2),
    p_quote_id,
    p_percentual,
    (v_avaliacao ->> 'alcada_percentual')::numeric,
    v_avaliacao ->> 'alcada_origem',
    p_custo_total,
    (v_avaliacao ->> 'margem_valor')::numeric,
    (v_avaliacao ->> 'margem_percentual')::numeric,
    (v_avaliacao ->> 'abaixo_de_2x_custo')::boolean
  )
  RETURNING * INTO v_request;

  RETURN jsonb_build_object(
    'status', 'pendente',
    'request_id', v_request.id,
    'expires_at', v_request.expires_at
  ) || v_avaliacao;
END;
$$;

COMMENT ON FUNCTION public.comercial_desconto_solicitar(uuid, numeric, text, numeric, numeric) IS
  'Acima da alcada: abre pedido ao Coordenador Comercial com prazo de 2h uteis. Dentro da alcada: nada a fazer.';

-- ---------------------------------------------------------------------------
-- 11. Decisao: reusa decide_approval_request, aplica no orcamento e registra a
--     margem exibida. Sem teto e sem segundo nivel (decisao do Joaquim).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_desconto_decidir(
  p_request_id uuid,
  p_decisao text,
  p_comentario text DEFAULT NULL,
  p_margem_exibida numeric DEFAULT NULL,
  p_percentual_concedido numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req public.approval_requests;
  v_resolved public.approval_requests;
  v_concedido numeric;
  v_valor numeric;
  v_desconto numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.approval_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'request_not_found';
  END IF;

  IF v_req.quote_id IS NULL THEN
    RAISE EXCEPTION 'request_sem_orcamento: %', p_request_id USING ERRCODE = 'check_violation';
  END IF;

  -- Quorum, prazo vencido e dupla decisao do mesmo aprovador ficam na funcao
  -- existente: a alcada nao reimplementa a fila.
  v_resolved := public.decide_approval_request(p_request_id, p_decisao, p_comentario);

  IF v_resolved.status = 'approved' THEN
    v_concedido := LEAST(GREATEST(COALESCE(p_percentual_concedido, v_req.percentual_pedido), 0), 100);
  ELSE
    v_concedido := NULL;
  END IF;

  -- Grava o concedido ANTES de tocar no orcamento: a trava le esse valor para
  -- saber que existe aprovacao para o percentual.
  UPDATE public.approval_requests
  SET percentual_concedido = v_concedido,
      margem_valor = COALESCE(p_margem_exibida, margem_valor),
      resolved_at = COALESCE(resolved_at, now())
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  IF v_req.status = 'approved' THEN
    v_valor := COALESCE(v_req.original_value, public.comercial_orcamento_valor(v_req.quote_id));
    v_desconto := ROUND(v_valor * v_concedido / 100.0, 2);

    UPDATE public.quotes
    SET discount_percent = v_concedido,
        discount_amount = v_desconto,
        updated_at = now()
    WHERE id = v_req.quote_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes, metadata)
  VALUES (
    auth.uid(),
    'desconto_' || v_req.status,
    'quotes',
    v_req.quote_id::text,
    jsonb_build_object(
      'alcada_percentual', v_req.alcada_percentual,
      'alcada_origem', v_req.alcada_origem,
      'percentual_pedido', v_req.percentual_pedido,
      'percentual_concedido', v_concedido,
      'margem_exibida', COALESCE(p_margem_exibida, v_req.margem_valor),
      'abaixo_de_2x_custo', v_req.abaixo_de_2x_custo
    ),
    jsonb_build_object(
      'approval_request_id', v_req.id,
      'comentario', p_comentario,
      'decidido_em', now()
    )
  );

  RETURN jsonb_build_object(
    'request_id', v_req.id,
    'status', v_req.status,
    'quote_id', v_req.quote_id,
    'percentual_concedido', v_concedido,
    'margem_exibida', COALESCE(p_margem_exibida, v_req.margem_valor),
    'abaixo_de_2x_custo', v_req.abaixo_de_2x_custo
  );
END;
$$;

COMMENT ON FUNCTION public.comercial_desconto_decidir(uuid, text, text, numeric, numeric) IS
  'Decisao do Coordenador Comercial: sem teto, sem segundo nivel; aplica no orcamento e guarda a margem vista.';

-- ---------------------------------------------------------------------------
-- 12. Fila do coordenador, com margem e aviso.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.comercial_desconto_fila(p_status text DEFAULT 'pending')
RETURNS TABLE (
  request_id uuid,
  quote_id uuid,
  orcamento text,
  cliente text,
  vendedor text,
  status text,
  percentual_pedido numeric,
  percentual_concedido numeric,
  alcada_percentual numeric,
  alcada_origem text,
  valor_original numeric,
  valor_pedido numeric,
  custo_total numeric,
  margem_valor numeric,
  margem_percentual numeric,
  abaixo_de_2x_custo boolean,
  justificativa text,
  solicitado_em timestamptz,
  expira_em timestamptz,
  horas_restantes numeric,
  decidido_em timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT r.id,
         r.quote_id,
         COALESCE(q.quote_number, q.title) AS orcamento,
         COALESCE(q.client_name, r.deal_name) AS cliente,
         COALESCE(s.name, 'Vendedor nao identificado') AS vendedor,
         r.status,
         r.percentual_pedido,
         r.percentual_concedido,
         r.alcada_percentual,
         r.alcada_origem,
         r.original_value,
         r.requested_value,
         r.custo_total,
         r.margem_valor,
         r.margem_percentual,
         r.abaixo_de_2x_custo,
         r.justification,
         r.created_at,
         r.expires_at,
         ROUND(GREATEST(EXTRACT(EPOCH FROM (r.expires_at - now())) / 3600.0, 0), 2) AS horas_restantes,
         r.resolved_at
  FROM public.approval_requests r
  LEFT JOIN public.quotes q ON q.id = r.quote_id
  LEFT JOIN public.salespeople s ON s.id = q.created_by
  WHERE r.quote_id IS NOT NULL
    AND (p_status IS NULL OR p_status = 'all' OR r.status = p_status)
  ORDER BY (r.status = 'pending') DESC, r.created_at DESC
  LIMIT 200;
END;
$$;

-- ---------------------------------------------------------------------------
-- 13. Trava do orcamento: desconto acima da alcada sem aprovacao nao grava.
--     Chamada de servico (service_role / sync do Gifts) passa, para nao quebrar
--     importacao legada.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.quotes_trava_desconto_acima_da_alcada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

DROP TRIGGER IF EXISTS quotes_trava_desconto_acima_da_alcada ON public.quotes;
CREATE TRIGGER quotes_trava_desconto_acima_da_alcada
  BEFORE INSERT OR UPDATE OF discount_percent, status ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.quotes_trava_desconto_acima_da_alcada();

-- ---------------------------------------------------------------------------
-- 14. Permissoes das RPCs novas.
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.comercial_horas_uteis_somar(timestamptz, numeric) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_orcamento_valor(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_desconto_workflow_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_vigente(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_definir(numeric, uuid, date, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_listar() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_historico(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_desconto_avaliar(uuid, numeric, numeric, numeric) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_desconto_solicitar(uuid, numeric, text, numeric, numeric) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_desconto_decidir(uuid, text, text, numeric, numeric) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_desconto_fila(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_desconto_checa_sobreposicao() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_alcada_desconto_registra() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.quotes_trava_desconto_acima_da_alcada() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.comercial_horas_uteis_somar(timestamptz, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_orcamento_valor(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_workflow_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_alcada_vigente(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_alcada_definir(numeric, uuid, date, date, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_alcada_listar() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_alcada_historico(integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_avaliar(uuid, numeric, numeric, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_solicitar(uuid, numeric, text, numeric, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_decidir(uuid, text, text, numeric, numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_fila(text) TO authenticated, service_role;REVOKE ALL ON FUNCTION public.decide_approval_request(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_approval_request(uuid, text, text) TO authenticated, service_role;

-- O vendedor nao enxerga custo nem margem (decisao 20:45). A avaliacao devolve
-- margem apenas para quem aprova; o Gifts pede so o percentual e a alcada.
CREATE OR REPLACE FUNCTION public.comercial_desconto_avaliar_vendedor(
  p_quote_id uuid,
  p_percentual numeric
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.comercial_desconto_avaliar(p_quote_id, p_percentual, NULL, NULL)
         - 'custo_total' - 'margem_valor' - 'margem_percentual' - 'abaixo_de_2x_custo'
$$;

COMMENT ON FUNCTION public.comercial_desconto_avaliar_vendedor(uuid, numeric) IS
  'Mesma avaliacao sem custo e sem margem: e o que o vendedor e o Gifts podem ver.';

REVOKE ALL ON FUNCTION public.comercial_desconto_avaliar_vendedor(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comercial_desconto_avaliar_vendedor(uuid, numeric) TO authenticated, service_role;