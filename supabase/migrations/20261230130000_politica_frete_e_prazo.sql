-- Política de frete e política de prazo de entrega (ordem do dono, 14/12,
-- especificação em ~/projetos/_docs/ECOSSISTEMA-COORDENACAO/COMERCIAL).
-- Um motor só para as duas políticas: versão imutável, avaliação append-only.

BEGIN;

CREATE TABLE IF NOT EXISTS public.comercial_politica (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL CHECK (tipo IN ('frete', 'prazo')),
  nome text NOT NULL,
  situacao text NOT NULL DEFAULT 'rascunho'
    CHECK (situacao IN ('rascunho', 'arquivada')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tipo, nome)
);

CREATE TABLE IF NOT EXISTS public.comercial_politica_versao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  politica_id uuid NOT NULL REFERENCES public.comercial_politica(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('frete', 'prazo')),
  numero integer NOT NULL CHECK (numero > 0),
  situacao text NOT NULL DEFAULT 'rascunho'
    CHECK (situacao IN ('rascunho', 'publicada', 'arquivada')),
  vigencia_inicio date,
  vigencia_fim date,
  regras jsonb NOT NULL DEFAULT '[]'::jsonb,
  publicada_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  publicada_em timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (politica_id, numero)
);

CREATE TABLE IF NOT EXISTS public.comercial_politica_avaliacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL CHECK (tipo IN ('frete', 'prazo')),
  versao_id uuid NOT NULL REFERENCES public.comercial_politica_versao(id) ON DELETE RESTRICT,
  referencia_id uuid,
  regra_indice integer,
  fatos jsonb NOT NULL,
  resultado jsonb NOT NULL,
  solicitado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comercial_avaliacao_ref
  ON public.comercial_politica_avaliacao (tipo, referencia_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.comercial_excecao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL CHECK (tipo IN ('frete', 'prazo', 'desconto')),
  referencia_id uuid,
  motivo text NOT NULL,
  decisao text CHECK (decisao IN ('pendente', 'aprovada', 'recusada')),
  decidido_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decidido_em timestamptz,
  observacao text,
  solicitado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comercial_periodo_pico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  inicio date NOT NULL,
  fim date NOT NULL,
  folga_dias integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (fim >= inicio)
);

ALTER TABLE public.comercial_politica ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comercial_politica_versao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comercial_politica_avaliacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comercial_excecao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comercial_periodo_pico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS comercial_politica_select ON public.comercial_politica;
CREATE POLICY comercial_politica_select ON public.comercial_politica
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS comercial_politica_write ON public.comercial_politica;
CREATE POLICY comercial_politica_write ON public.comercial_politica
  FOR ALL TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS comercial_versao_select ON public.comercial_politica_versao;
CREATE POLICY comercial_versao_select ON public.comercial_politica_versao
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS comercial_versao_write ON public.comercial_politica_versao;
CREATE POLICY comercial_versao_write ON public.comercial_politica_versao
  FOR ALL TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS comercial_avaliacao_select ON public.comercial_politica_avaliacao;
CREATE POLICY comercial_avaliacao_select ON public.comercial_politica_avaliacao
  FOR SELECT TO authenticated USING (public.is_admin_or_manager(auth.uid()));
DROP POLICY IF EXISTS comercial_avaliacao_insert ON public.comercial_politica_avaliacao;
CREATE POLICY comercial_avaliacao_insert ON public.comercial_politica_avaliacao
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS comercial_excecao_select ON public.comercial_excecao;
CREATE POLICY comercial_excecao_select ON public.comercial_excecao
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS comercial_excecao_insert ON public.comercial_excecao;
CREATE POLICY comercial_excecao_insert ON public.comercial_excecao
  FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS comercial_excecao_update ON public.comercial_excecao;
CREATE POLICY comercial_excecao_update ON public.comercial_excecao
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS comercial_pico_select ON public.comercial_periodo_pico;
CREATE POLICY comercial_pico_select ON public.comercial_periodo_pico
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS comercial_pico_write ON public.comercial_periodo_pico;
CREATE POLICY comercial_pico_write ON public.comercial_periodo_pico
  FOR ALL TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

GRANT SELECT ON public.comercial_politica TO authenticated;
GRANT SELECT ON public.comercial_politica_versao TO authenticated;
GRANT SELECT, INSERT ON public.comercial_politica_avaliacao TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.comercial_excecao TO authenticated;
GRANT SELECT ON public.comercial_periodo_pico TO authenticated;
GRANT ALL ON public.comercial_politica TO service_role;
GRANT ALL ON public.comercial_politica_versao TO service_role;
GRANT ALL ON public.comercial_politica_avaliacao TO service_role;
GRANT ALL ON public.comercial_excecao TO service_role;
GRANT ALL ON public.comercial_periodo_pico TO service_role;

-- Histórico e avaliação só aceitam acréscimo (regra: guardar tudo para sempre).
CREATE OR REPLACE FUNCTION public.bloquear_mudanca_avaliacao_comercial()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp' AS $$
BEGIN
  RAISE EXCEPTION 'avaliacao_de_politica_so_aceita_acrescimo';
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_avaliacao_append_only ON public.comercial_politica_avaliacao;
CREATE TRIGGER trg_comercial_avaliacao_append_only
  BEFORE UPDATE OR DELETE ON public.comercial_politica_avaliacao
  FOR EACH ROW EXECUTE FUNCTION public.bloquear_mudanca_avaliacao_comercial();

-- Versão publicada não muda mais: editar = nova versão.
CREATE OR REPLACE FUNCTION public.bloquear_mudanca_versao_publicada()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp' AS $$
BEGIN
  IF OLD.situacao IN ('publicada', 'arquivada')
     AND (NEW.regras IS DISTINCT FROM OLD.regras
          OR NEW.vigencia_inicio IS DISTINCT FROM OLD.vigencia_inicio)
  THEN
    RAISE EXCEPTION 'versao_publicada_nao_muda_crie_outra'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_versao_imutavel ON public.comercial_politica_versao;
CREATE TRIGGER trg_comercial_versao_imutavel
  BEFORE UPDATE ON public.comercial_politica_versao
  FOR EACH ROW EXECUTE FUNCTION public.bloquear_mudanca_versao_publicada();

-- Valor numérico de um campo do fato, aceitando caminho com ponto.
CREATE OR REPLACE FUNCTION public.comercial_fato_numero(_fatos jsonb, _campo text)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public', 'pg_temp' AS $$
  SELECT CASE
    WHEN jsonb_typeof(_fatos #> string_to_array(_campo, '.')) = 'number'
      THEN (_fatos #>> string_to_array(_campo, '.'))::numeric
    ELSE NULL
  END;
$$;

-- Uma condição: campo, operador e valor. Condição sem dado do fato NÃO casa.
CREATE OR REPLACE FUNCTION public.comercial_condicao_casa(_fatos jsonb, _cond jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_valor numeric;
  v_texto text;
  v_op text := COALESCE(_cond->>'op', 'igual');
  v_alvo text := _cond->>'valor';
  v_lista text[];
BEGIN
  v_valor := public.comercial_fato_numero(_fatos, _cond->>'campo');
  v_texto := lower(COALESCE(_fatos #>> string_to_array(_cond->>'campo', '.'), ''));

  IF v_valor IS NULL AND v_texto = '' AND v_op <> 'nao_existe' THEN
    RETURN false;
  END IF;

  CASE v_op
    WHEN 'igual' THEN RETURN v_texto = lower(v_alvo);
    WHEN 'diferente' THEN RETURN v_texto <> lower(v_alvo);
    WHEN 'maior' THEN RETURN v_valor > v_alvo::numeric;
    WHEN 'maior_igual' THEN RETURN v_valor >= v_alvo::numeric;
    WHEN 'menor' THEN RETURN v_valor < v_alvo::numeric;
    WHEN 'menor_igual' THEN RETURN v_valor <= v_alvo::numeric;
    WHEN 'entre' THEN
      RETURN v_valor BETWEEN (_cond->>'de')::numeric AND (_cond->>'ate')::numeric;
    WHEN 'na_lista' THEN
      SELECT array_agg(lower(trim(x))) INTO v_lista
        FROM jsonb_array_elements_text(COALESCE(_cond->'valores', '[]'::jsonb)) AS x;
      RETURN v_lista IS NOT NULL AND v_texto = ANY (v_lista);
    WHEN 'nao_existe' THEN
      RETURN NOT (_fatos ? (_cond->>'campo'));
    ELSE
      RAISE EXCEPTION 'operador de condicao desconhecido: %', v_op
        USING ERRCODE = '22023';
  END CASE;
END;
$$;

-- Escolhe a primeira regra que casa (ordem do campo `ordem`) e devolve o
-- índice + as saídas da regra. Regra sem condições é a regra padrão.
CREATE OR REPLACE FUNCTION public.comercial_politica_escolher_regra(
  _regras jsonb,
  _fatos jsonb
)
RETURNS TABLE (regra_indice integer, saidas jsonb)
LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_regra jsonb;
  v_cond jsonb;
  v_casa boolean;
  v_i integer := 0;
BEGIN
  FOR v_regra IN
    SELECT r FROM jsonb_array_elements(COALESCE(_regras, '[]'::jsonb)) AS r
    ORDER BY COALESCE((r->>'ordem')::integer, 0)
  LOOP
    v_i := v_i + 1;
    v_casa := true;
    FOR v_cond IN
      SELECT c FROM jsonb_array_elements(COALESCE(v_regra->'condicoes', '[]'::jsonb)) AS c
    LOOP
      IF NOT public.comercial_condicao_casa(_fatos, v_cond) THEN
        v_casa := false;
        EXIT;
      END IF;
    END LOOP;
    IF v_casa THEN
      regra_indice := v_i;
      saidas := COALESCE(v_regra->'saidas', '{}'::jsonb);
      RETURN NEXT;
      RETURN;
    END IF;
  END LOOP;
  regra_indice := NULL;
  saidas := NULL;
  RETURN NEXT;
END;
$$;

-- Avaliação de frete: aplica teto (reais, % do frete, % da venda, vale o
-- menor), modo de pagamento, acréscimo, mínimo e arredondamento.
CREATE OR REPLACE FUNCTION public.frete_politica_avaliar(
  _fatos jsonb,
  _referencia_id uuid DEFAULT NULL,
  _gravar boolean DEFAULT true
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_versao public.comercial_politica_versao;
  v_regra integer;
  v_saidas jsonb;
  v_frete numeric := COALESCE((_fatos->>'frete_cotado')::numeric, 0);
  v_venda numeric := COALESCE((_fatos->>'valor_venda')::numeric, 0);
  v_modo text;
  v_teto numeric;
  v_teto_reais numeric;
  v_teto_pct_frete numeric;
  v_teto_pct_venda numeric;
  v_assumido numeric;
  v_cobrado numeric;
  v_acrescimo numeric := 0;
  v_minimo numeric := 0;
  v_resultado jsonb;
  v_confirmar boolean := COALESCE((_fatos->>'faltando_dado')::boolean, false);
BEGIN
  SELECT * INTO v_versao
    FROM public.comercial_politica_versao
   WHERE tipo = 'frete' AND situacao = 'publicada'
     AND (vigencia_inicio IS NULL OR vigencia_inicio <= current_date)
     AND (vigencia_fim IS NULL OR vigencia_fim >= current_date)
   ORDER BY publicada_em DESC NULLS LAST, numero DESC
   LIMIT 1;

  IF v_versao.id IS NULL THEN
    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_confirmar THEN 'a_confirmar' ELSE 'a_combinar' END,
      'cobrado', NULL, 'assumido', NULL, 'versao_id', NULL, 'regra_indice', NULL,
      'texto', 'Frete a combinar — nenhuma política de frete publicada.',
      'alerta', NULL, 'exige_aprovacao', false);
    -- Sem regra publicada a resposta também é uma avaliação: entra na trilha.
    IF _gravar THEN
      INSERT INTO public.comercial_politica_avaliacao (
        tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por
      ) VALUES ('frete', NULL, _referencia_id, NULL, _fatos, v_resultado, auth.uid());
    END IF;
    RETURN v_resultado;
  END IF;

  SELECT r.regra_indice, r.saidas INTO v_regra, v_saidas
    FROM public.comercial_politica_escolher_regra(v_versao.regras, _fatos) r;

  IF v_saidas IS NULL THEN
    RAISE EXCEPTION 'politica_de_frete_sem_regra_padrao (versao %)', v_versao.id
      USING ERRCODE = '55000';
  END IF;

  v_modo := COALESCE(v_saidas->>'quem_paga', 'a_combinar');

  IF v_confirmar OR v_modo = 'a_combinar' OR v_frete <= 0 THEN
    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_confirmar OR v_frete <= 0 THEN 'a_confirmar' ELSE 'a_combinar' END,
      'cobrado', NULL, 'assumido', NULL,
      'versao_id', v_versao.id, 'regra_indice', v_regra,
      'texto', COALESCE(v_saidas->>'texto', 'Frete a combinar.'),
      'alerta', NULL,
      'exige_aprovacao', COALESCE((v_saidas->>'exige_aprovacao')::boolean, false));
  ELSE
    v_teto_reais := NULLIF(v_saidas->>'teto_reais', '')::numeric;
    v_teto_pct_frete := NULLIF(v_saidas->>'teto_pct_frete', '')::numeric;
    v_teto_pct_venda := NULLIF(v_saidas->>'teto_pct_venda', '')::numeric;

    v_teto := v_frete;
    IF v_teto_reais IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_teto_reais);
    END IF;
    IF v_teto_pct_frete IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_frete * v_teto_pct_frete / 100);
    END IF;
    IF v_teto_pct_venda IS NOT NULL THEN
      v_teto := LEAST(v_teto, v_venda * v_teto_pct_venda / 100);
    END IF;

    v_assumido := CASE v_modo
      WHEN 'cliente' THEN 0
      WHEN 'promo' THEN v_frete
      WHEN 'teto' THEN GREATEST(LEAST(v_frete, v_teto), 0)
      WHEN 'dividido' THEN round(v_frete * COALESCE((v_saidas->>'dividido_pct_promo')::numeric, 50) / 100, 2)
      ELSE 0
    END;

    v_cobrado := GREATEST(v_frete - v_assumido, 0);

    v_acrescimo := COALESCE((v_saidas->>'acrescimo_pct')::numeric, 0) * v_cobrado / 100
                 + COALESCE((v_saidas->>'acrescimo_valor')::numeric, 0);
    v_minimo := COALESCE((v_saidas->>'minimo_cobrado')::numeric, 0);
    IF v_cobrado > 0 THEN
      v_cobrado := GREATEST(v_cobrado + v_acrescimo, v_minimo);
    END IF;
    v_cobrado := round(v_cobrado, COALESCE((v_saidas->>'casas_decimais')::integer, 2));

    v_resultado := jsonb_build_object(
      'situacao', CASE WHEN v_assumido >= v_frete THEN 'promo_paga' ELSE 'cliente_paga' END,
      'frete_cotado', v_frete,
      'cobrado', v_cobrado,
      'assumido', v_assumido,
      'versao_id', v_versao.id,
      'regra_indice', v_regra,
      'quem_paga', v_modo,
      'teto', v_teto,
      'texto', COALESCE(v_saidas->>'texto', ''),
      'alerta', CASE
        WHEN v_venda > 0 AND v_frete >= v_venda * COALESCE((v_saidas->>'alerta_pct_venda')::numeric, 20) / 100
          THEN 'frete_alto_sobre_a_venda'
        WHEN v_saidas->>'alerta_margem_minima' = 'true'
          AND COALESCE((_fatos->>'margem_reais')::numeric, 0) < 0
          THEN 'margem_negativa'
        ELSE NULL END,
      'exige_aprovacao', COALESCE((v_saidas->>'exige_aprovacao')::boolean, false));
  END IF;

  IF _gravar THEN
    INSERT INTO public.comercial_politica_avaliacao (
      tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por
    ) VALUES (
      'frete', v_versao.id, _referencia_id, v_regra, _fatos, v_resultado, auth.uid()
    );
  END IF;

  RETURN v_resultado;
END;
$$;

CREATE OR REPLACE FUNCTION public.frete_politica_simular(_fatos jsonb)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
  SELECT public.frete_politica_avaliar(_fatos, NULL, false);
$$;

-- Avaliação de prazo: soma as etapas informadas (dias úteis), aplica folga da
-- regra e dos períodos de pico, compara com a data do evento.
CREATE OR REPLACE FUNCTION public.prazo_politica_avaliar(
  _fatos jsonb,
  _referencia_id uuid DEFAULT NULL,
  _gravar boolean DEFAULT true
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_versao public.comercial_politica_versao;
  v_regra integer;
  v_saidas jsonb;
  v_etapas jsonb := COALESCE(_fatos->'etapas', '[]'::jsonb);
  v_soma integer := 0;
  v_folga integer := 0;
  v_pico integer := 0;
  v_total integer;
  v_minimo integer;
  v_data_evento date := NULLIF(_fatos->>'data_evento', '')::date;
  v_limite date;
  v_viabilidade text;
  v_resultado jsonb;
  v_faltando boolean := COALESCE((_fatos->>'faltando_dado')::boolean, false);
BEGIN
  SELECT COALESCE(sum((e->>'dias')::numeric), 0)::integer INTO v_soma
    FROM jsonb_array_elements(v_etapas) AS e;

  IF v_faltando THEN
    v_resultado := jsonb_build_object(
      'situacao', 'a_confirmar', 'dias_uteis', v_soma, 'folga', 0,
      'texto', 'Prazo a confirmar — falta cadastro de tempo em alguma etapa.',
      'etapas', v_etapas, 'versao_id', NULL, 'regra_indice', NULL);
    IF _gravar THEN
      INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
      VALUES ('prazo', NULL, _referencia_id, NULL, _fatos, v_resultado, auth.uid());
    END IF;
    RETURN v_resultado;
  END IF;

  SELECT * INTO v_versao
    FROM public.comercial_politica_versao
   WHERE tipo = 'prazo' AND situacao = 'publicada'
     AND (vigencia_inicio IS NULL OR vigencia_inicio <= current_date)
     AND (vigencia_fim IS NULL OR vigencia_fim >= current_date)
   ORDER BY publicada_em DESC NULLS LAST, numero DESC
   LIMIT 1;

  IF v_versao.id IS NOT NULL THEN
    SELECT r.regra_indice, r.saidas INTO v_regra, v_saidas
      FROM public.comercial_politica_escolher_regra(v_versao.regras, _fatos) r;
  END IF;

  IF v_saidas IS NOT NULL THEN
    v_folga := COALESCE((v_saidas->>'folga_dias')::integer, 0)
             + round(v_soma * COALESCE((v_saidas->>'folga_pct')::numeric, 0) / 100);
  END IF;

  SELECT COALESCE(sum(folga_dias), 0)::integer INTO v_pico
    FROM public.comercial_periodo_pico
   WHERE ativo AND current_date BETWEEN inicio AND fim;

  v_total := v_soma + v_folga + v_pico;
  v_minimo := COALESCE((v_saidas->>'prazo_minimo_dias')::integer, 0);
  v_limite := current_date + v_total;

  v_viabilidade := CASE
    WHEN v_data_evento IS NULL THEN 'sem_data'
    WHEN v_limite <= v_data_evento THEN 'viavel'
    WHEN v_limite <= v_data_evento + 3 THEN 'apertado'
    ELSE 'inviavel' END;

  v_resultado := jsonb_build_object(
    'situacao', CASE WHEN v_versao.id IS NULL THEN 'sem_politica' ELSE 'calculado' END,
    'dias_uteis', v_soma,
    'folga', v_folga + v_pico,
    'total_dias', v_total,
    'data_limite', v_limite,
    'data_evento', v_data_evento,
    'viabilidade', v_viabilidade,
    'prazo_minimo', v_minimo,
    'exige_aprovacao', v_viabilidade = 'inviavel'
      OR (v_minimo > 0 AND v_total < v_minimo)
      OR COALESCE((v_saidas->>'exige_aprovacao')::boolean, false),
    'prioridade', COALESCE(v_saidas->>'prioridade', 'normal'),
    'texto', COALESCE(NULLIF(v_saidas->>'texto', ''),
      'Prazo calculado a partir da aprovação do pedido e da arte.'),
    'etapas', v_etapas,
    'versao_id', v_versao.id,
    'regra_indice', v_regra);

  IF _gravar THEN
    INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
    VALUES ('prazo', v_versao.id, _referencia_id, v_regra, _fatos, v_resultado, auth.uid());
  END IF;

  RETURN v_resultado;
END;
$$;

CREATE OR REPLACE FUNCTION public.prazo_politica_simular(_fatos jsonb)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
  SELECT public.prazo_politica_avaliar(_fatos, NULL, false);
$$;

-- Publicar: congela a versão e arquiva a anterior do mesmo tipo.
CREATE OR REPLACE FUNCTION public.comercial_politica_publicar(_versao_id uuid)
RETURNS public.comercial_politica_versao
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v public.comercial_politica_versao;
BEGIN
  IF NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'somente_coordenador_comercial_publica' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v FROM public.comercial_politica_versao WHERE id = _versao_id FOR UPDATE;
  IF v.id IS NULL THEN
    RAISE EXCEPTION 'versao_inexistente' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.comercial_politica_versao
     SET situacao = 'arquivada'
   WHERE tipo = v.tipo AND situacao = 'publicada' AND id <> v.id;

  UPDATE public.comercial_politica_versao
     SET situacao = 'publicada',
         publicada_por = auth.uid(),
         publicada_em = now(),
         vigencia_inicio = COALESCE(vigencia_inicio, current_date)
   WHERE id = v.id
  RETURNING * INTO v;

  RETURN v;
END;
$$;

-- Nova versão a partir da anterior (rascunho) mantendo a história.
CREATE OR REPLACE FUNCTION public.comercial_politica_nova_versao(_politica_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_pol public.comercial_politica;
  v_ultima public.comercial_politica_versao;
  v_novo uuid;
BEGIN
  IF NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'somente_coordenador_comercial_edita' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_pol FROM public.comercial_politica WHERE id = _politica_id;
  IF v_pol.id IS NULL THEN
    RAISE EXCEPTION 'politica_inexistente' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_ultima FROM public.comercial_politica_versao
   WHERE politica_id = _politica_id ORDER BY numero DESC LIMIT 1;

  INSERT INTO public.comercial_politica_versao (
    politica_id, tipo, numero, situacao, regras, created_by
  ) VALUES (
    _politica_id, v_pol.tipo, COALESCE(v_ultima.numero, 0) + 1, 'rascunho',
    COALESCE(v_ultima.regras, '[]'::jsonb), auth.uid()
  ) RETURNING id INTO v_novo;

  RETURN v_novo;
END;
$$;

REVOKE ALL ON FUNCTION public.frete_politica_avaliar(jsonb, uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.frete_politica_simular(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.prazo_politica_avaliar(jsonb, uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.prazo_politica_simular(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.comercial_politica_publicar(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.comercial_politica_nova_versao(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.frete_politica_avaliar(jsonb, uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.frete_politica_simular(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prazo_politica_avaliar(jsonb, uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prazo_politica_simular(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_politica_publicar(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_politica_nova_versao(uuid) TO authenticated, service_role;

-- Rascunho da política de frete de 05/11/2026 (quem publica é o Coordenador).
INSERT INTO public.comercial_politica (tipo, nome, situacao)
SELECT 'frete', 'Frete ao cliente — base 05/11/2026', 'rascunho'
WHERE NOT EXISTS (
  SELECT 1 FROM public.comercial_politica WHERE tipo = 'frete'
);

INSERT INTO public.comercial_politica_versao (politica_id, tipo, numero, situacao, regras)
SELECT p.id, 'frete', 1, 'rascunho', '[
  {"ordem": 0, "nome": "Até R$ 2.999,99 — cliente paga",
   "condicoes": [{"campo": "valor_venda", "op": "menor_igual", "valor": "2999.99"}],
   "saidas": {"quem_paga": "cliente", "texto": "Frete por conta do cliente.",
              "alerta_pct_venda": 20}},
  {"ordem": 1, "nome": "R$ 3.000 a 4.999,99 — Promo até R$ 150",
   "condicoes": [{"campo": "valor_venda", "op": "entre", "de": "3000", "ate": "4999.99"}],
   "saidas": {"quem_paga": "teto", "teto_reais": 150,
              "texto": "Frete por nossa conta até R$ 150,00.",
              "alerta_pct_venda": 20}},
  {"ordem": 2, "nome": "R$ 5.000 a 9.999,99 — Promo até R$ 250",
   "condicoes": [{"campo": "valor_venda", "op": "entre", "de": "5000", "ate": "9999.99"}],
   "saidas": {"quem_paga": "teto", "teto_reais": 250,
              "texto": "Frete por nossa conta até R$ 250,00.",
              "alerta_pct_venda": 20}},
  {"ordem": 3, "nome": "A partir de R$ 10.000 — Promo paga",
   "condicoes": [{"campo": "valor_venda", "op": "maior_igual", "valor": "10000"}],
   "saidas": {"quem_paga": "promo", "texto": "Frete por nossa conta.",
              "alerta_pct_venda": 20}},
  {"ordem": 99, "nome": "Padrão (regra obrigatória)",
   "condicoes": [],
   "saidas": {"quem_paga": "a_combinar",
              "texto": "Frete a combinar.", "alerta_pct_venda": 20}}
]'::jsonb
FROM public.comercial_politica p
WHERE p.tipo = 'frete'
  AND NOT EXISTS (
    SELECT 1 FROM public.comercial_politica_versao v WHERE v.politica_id = p.id
  );

COMMIT;
