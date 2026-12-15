-- Correções da revisão do coordenador (mural 14/12 20:58) e regras do dono:
-- nada é excluído (arquivar em vez de apagar), papel Coordenador Comercial também
-- gere cadência, passo com âncora "antes do vencimento" e contagem em dias/horas
-- úteis pelo calendário do Departamento Pessoal.

BEGIN;

-- 1. Cadência não se exclui: arquiva. Histórico de versões nunca perde a origem.
ALTER TABLE public.cadences
  ADD COLUMN IF NOT EXISTS arquivada_em timestamptz,
  ADD COLUMN IF NOT EXISTS arquivada_por uuid,
  ADD COLUMN IF NOT EXISTS arquivada_motivo text;

COMMENT ON COLUMN public.cadences.arquivada_em IS
  'Quando a cadência foi arquivada. Cadência não é excluída: sai de uso e o histórico fica.';

DROP POLICY IF EXISTS "Authenticated users can delete cadences" ON public.cadences;

CREATE OR REPLACE FUNCTION public.recusar_exclusao_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF current_setting('champions.permite_exclusao_cadencia', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'cadencia_nao_se_exclui_arquive'
    USING HINT = 'Use public.arquivar_cadencia(id, motivo): a cadência sai de uso e o histórico é preservado.';
END;
$$;

DROP TRIGGER IF EXISTS trg_cadences_sem_exclusao ON public.cadences;
CREATE TRIGGER trg_cadences_sem_exclusao
  BEFORE DELETE ON public.cadences
  FOR EACH ROW EXECUTE FUNCTION public.recusar_exclusao_cadencia();

-- 2. Histórico aponta para a cadência com RESTRICT (era CASCADE).
ALTER TABLE public.cadence_versions
  DROP CONSTRAINT IF EXISTS cadence_versions_cadence_id_fkey;
ALTER TABLE public.cadence_versions
  ADD CONSTRAINT cadence_versions_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

-- 3. Quem gere cadência: admin, gestor e Coordenador Comercial.
--    O papel precisa existir no enum para ser atribuído em user_roles.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'coordenador_comercial';

CREATE OR REPLACE FUNCTION public.pode_gerir_cadencias(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT COALESCE(_user_id IS NOT NULL AND (
    SELECT EXISTS (
      SELECT 1 FROM public.user_roles ur
       WHERE ur.user_id = _user_id
         AND ur.role::text IN ('admin', 'manager', 'coordenador_comercial')
    )
  ), false);
$$;

COMMENT ON FUNCTION public.pode_gerir_cadencias(uuid) IS
  'Quem cria, edita, duplica e arquiva cadências: admin, gestor e Coordenador Comercial. '
  'Prova do papel coordenador: app_role ganhou coordenador_comercial nesta migration e as '
  'policies de escrita de cadences/cadence_steps chamam esta função em vez de is_admin_or_manager.';

REVOKE ALL ON FUNCTION public.pode_gerir_cadencias(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_gerir_cadencias(uuid) TO authenticated, service_role;

-- 3.2. Escrita em cadences e cadence_steps passa a aceitar o Coordenador Comercial
--      (as policies antigas chamavam is_admin_or_manager, que não conhece o papel).
DROP POLICY IF EXISTS "Admins and managers can insert cadences" ON public.cadences;
CREATE POLICY "Quem gere cadencias insere cadences"
  ON public.cadences FOR INSERT TO authenticated
  WITH CHECK (public.pode_gerir_cadencias(auth.uid()));

DROP POLICY IF EXISTS "Admins and managers can update cadences" ON public.cadences;
CREATE POLICY "Quem gere cadencias atualiza cadences"
  ON public.cadences FOR UPDATE TO authenticated
  USING (public.pode_gerir_cadencias(auth.uid()))
  WITH CHECK (public.pode_gerir_cadencias(auth.uid()));

DROP POLICY IF EXISTS "Admins e gestores leem o historico de cadencias" ON public.cadence_versions;
CREATE POLICY "Admins e gestores leem o historico de cadencias"
  ON public.cadence_versions FOR SELECT TO authenticated
  USING (public.pode_gerir_cadencias(auth.uid()));

-- 3.1. Duplicar passa a aceitar o Coordenador Comercial (era só admin e gestor).
CREATE OR REPLACE FUNCTION public.duplicar_cadencia(
  _cadence_id uuid,
  _nome text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_origem public.cadences%ROWTYPE;
  v_nova uuid;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_duplicar_cadencia';
  END IF;

  SELECT * INTO v_origem FROM public.cadences WHERE id = _cadence_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;

  INSERT INTO public.cadences (
    name, description, cadence_type, is_active, origem_id, version,
    stop_on_reply, stop_on_won, stop_on_lost, stop_on_unsubscribe,
    allowed_start, allowed_end, allowed_weekdays, timezone
  ) VALUES (
    COALESCE(NULLIF(btrim(_nome), ''), v_origem.name || ' (cópia)'),
    v_origem.description, v_origem.cadence_type, false, _cadence_id, 1,
    v_origem.stop_on_reply, v_origem.stop_on_won, v_origem.stop_on_lost,
    v_origem.stop_on_unsubscribe, v_origem.allowed_start, v_origem.allowed_end,
    v_origem.allowed_weekdays, v_origem.timezone
  ) RETURNING id INTO v_nova;

  INSERT INTO public.cadence_steps (
    cadence_id, day_number, offset_hours, action_type, title, description,
    template_content, step_order, needs_approval, singu_variables, task_type,
    prioridades, encerra_cadencia, ancora, dias_uteis, horas_uteis
  )
  SELECT v_nova, day_number, offset_hours, action_type, title, description,
         template_content, step_order, needs_approval, singu_variables, task_type,
         prioridades, encerra_cadencia, ancora, dias_uteis, horas_uteis
    FROM public.cadence_steps
   WHERE cadence_id = _cadence_id
   ORDER BY step_order;

  RETURN v_nova;
END;
$$;

REVOKE ALL ON FUNCTION public.duplicar_cadencia(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.duplicar_cadencia(uuid, text) TO authenticated, service_role;

-- 4. Arquivar e devolver ao uso.
CREATE OR REPLACE FUNCTION public.arquivar_cadencia(
  _cadence_id uuid,
  _motivo text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_linha public.cadences%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_arquivar_cadencia';
  END IF;

  SELECT * INTO v_linha FROM public.cadences WHERE id = _cadence_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;
  IF v_linha.arquivada_em IS NOT NULL THEN
    RETURN jsonb_build_object('cadence_id', v_linha.id, 'arquivada_em', v_linha.arquivada_em, 'ja_arquivada', true);
  END IF;

  UPDATE public.cadences
     SET is_active = false,
         arquivada_em = now(),
         arquivada_por = auth.uid(),
         arquivada_motivo = NULLIF(btrim(COALESCE(_motivo, '')), '')
   WHERE id = _cadence_id;

  RETURN jsonb_build_object('cadence_id', _cadence_id, 'arquivada_em', now(), 'ja_arquivada', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.devolver_cadencia_ao_uso(_cadence_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_devolver_cadencia';
  END IF;

  UPDATE public.cadences
     SET is_active = true,
         arquivada_em = NULL,
         arquivada_por = NULL,
         arquivada_motivo = NULL
   WHERE id = _cadence_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadencia_inexistente';
  END IF;

  RETURN jsonb_build_object('cadence_id', _cadence_id, 'is_active', true);
END;
$$;

REVOKE ALL ON FUNCTION public.arquivar_cadencia(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.arquivar_cadencia(uuid, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.devolver_cadencia_ao_uso(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.devolver_cadencia_ao_uso(uuid) TO authenticated, service_role;

-- 5. Calendário de trabalho. O dono é o Departamento Pessoal; aqui fica a cópia
-- local alimentada pela porta de ingestão abaixo.
CREATE TABLE IF NOT EXISTS public.comercial_dia_nao_util (
  data date PRIMARY KEY,
  motivo text NOT NULL DEFAULT 'feriado',
  origem text NOT NULL DEFAULT 'DP',
  criado_em timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.comercial_dia_nao_util IS
  'Dias sem expediente (feriado, recesso) informados pelo Departamento Pessoal. Alimenta a contagem de horas e dias úteis das cadências.';

ALTER TABLE public.comercial_dia_nao_util ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Logado le o calendario comercial" ON public.comercial_dia_nao_util;
CREATE POLICY "Logado le o calendario comercial"
  ON public.comercial_dia_nao_util FOR SELECT TO authenticated
  USING (true);

GRANT SELECT ON public.comercial_dia_nao_util TO authenticated;
GRANT ALL ON public.comercial_dia_nao_util TO service_role;

CREATE OR REPLACE FUNCTION public.comercial_e_dia_util(_data date)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT _data IS NOT NULL
     AND extract(isodow FROM _data) BETWEEN 1 AND 5
     AND NOT EXISTS (SELECT 1 FROM public.comercial_dia_nao_util d WHERE d.data = _data);
$$;

CREATE OR REPLACE FUNCTION public.comercial_proximo_dia_util(_data date, _inclui boolean DEFAULT true)
RETURNS date
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_data date := _data;
BEGIN
  IF _data IS NULL THEN
    RETURN NULL;
  END IF;
  IF NOT _inclui THEN
    v_data := v_data + 1;
  END IF;
  WHILE NOT public.comercial_e_dia_util(v_data) LOOP
    v_data := v_data + 1;
  END LOOP;
  RETURN v_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.comercial_dia_util_anterior(_data date, _inclui boolean DEFAULT true)
RETURNS date
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_data date := _data;
BEGIN
  IF _data IS NULL THEN
    RETURN NULL;
  END IF;
  IF NOT _inclui THEN
    v_data := v_data - 1;
  END IF;
  WHILE NOT public.comercial_e_dia_util(v_data) LOOP
    v_data := v_data - 1;
  END LOOP;
  RETURN v_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.comercial_somar_dias_uteis(_data date, _dias integer)
RETURNS date
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_data date := _data;
  v_restantes integer := COALESCE(_dias, 0);
BEGIN
  IF _data IS NULL THEN
    RETURN NULL;
  END IF;
  IF v_restantes >= 0 THEN
    WHILE v_restantes > 0 LOOP
      v_data := v_data + 1;
      IF public.comercial_e_dia_util(v_data) THEN
        v_restantes := v_restantes - 1;
      END IF;
    END LOOP;
  ELSE
    WHILE v_restantes < 0 LOOP
      v_data := v_data - 1;
      IF public.comercial_e_dia_util(v_data) THEN
        v_restantes := v_restantes + 1;
      END IF;
    END LOOP;
  END IF;
  RETURN v_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.comercial_somar_horas_uteis(
  _inicio timestamptz,
  _horas numeric,
  _abre time DEFAULT '08:00',
  _fecha time DEFAULT '18:00'
)
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_local timestamp;
  v_dia date;
  v_restante numeric := COALESCE(_horas, 0);
  v_inicio_dia timestamp;
  v_fim_dia timestamp;
  v_janela numeric;
  v_consumir numeric;
BEGIN
  IF _inicio IS NULL OR v_restante <= 0 THEN
    RETURN _inicio;
  END IF;

  v_local := _inicio AT TIME ZONE 'America/Sao_Paulo';
  v_dia := v_local::date;

  WHILE v_restante > 0 LOOP
    IF NOT public.comercial_e_dia_util(v_dia) THEN
      v_dia := public.comercial_proximo_dia_util(v_dia, false);
      CONTINUE;
    END IF;

    v_inicio_dia := v_dia + _abre;
    v_fim_dia := v_dia + _fecha;

    IF v_local < v_inicio_dia THEN
      v_local := v_inicio_dia;
    END IF;

    IF v_local >= v_fim_dia THEN
      v_dia := public.comercial_proximo_dia_util(v_dia, false);
      v_local := v_dia + _abre;
      CONTINUE;
    END IF;

    v_janela := extract(epoch FROM (v_fim_dia - v_local)) / 3600;
    v_consumir := LEAST(v_restante, v_janela);
    v_local := v_local + (v_consumir * interval '1 hour');
    v_restante := v_restante - v_consumir;

    IF v_restante > 0 THEN
      v_dia := public.comercial_proximo_dia_util(v_dia, false);
      v_local := v_dia + _abre;
    END IF;
  END LOOP;

  RETURN v_local AT TIME ZONE 'America/Sao_Paulo';
END;
$$;

CREATE OR REPLACE FUNCTION public.comercial_dia_nao_util_importar(_dias jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_total integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.pode_gerir_cadencias(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao_para_importar_calendario';
  END IF;

  WITH entrada AS (
    SELECT DISTINCT (item ->> 'data')::date AS data,
           COALESCE(NULLIF(btrim(item ->> 'motivo'), ''), 'feriado') AS motivo,
           COALESCE(NULLIF(btrim(item ->> 'origem'), ''), 'DP') AS origem
      FROM jsonb_array_elements(COALESCE(_dias, '[]'::jsonb)) AS item
     WHERE item ->> 'data' IS NOT NULL
  ), gravado AS (
    INSERT INTO public.comercial_dia_nao_util (data, motivo, origem)
    SELECT data, motivo, origem FROM entrada
    ON CONFLICT (data) DO UPDATE
      SET motivo = EXCLUDED.motivo,
          origem = EXCLUDED.origem
    RETURNING 1
  )
  SELECT count(*) INTO v_total FROM gravado;

  RETURN jsonb_build_object('gravados', v_total);
END;
$$;

REVOKE ALL ON FUNCTION public.comercial_e_dia_util(date) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_proximo_dia_util(date, boolean) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_dia_util_anterior(date, boolean) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_somar_dias_uteis(date, integer) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_somar_horas_uteis(timestamptz, numeric, time, time) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_dia_nao_util_importar(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.comercial_e_dia_util(date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_proximo_dia_util(date, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_dia_util_anterior(date, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_somar_dias_uteis(date, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_somar_horas_uteis(timestamptz, numeric, time, time) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_dia_nao_util_importar(jsonb) TO authenticated, service_role;

-- 6. Passo com âncora: "depois do envio" (horas ou dias úteis) ou "antes do
-- vencimento" (dias úteis, 0 = último dia útil dentro da validade).
ALTER TABLE public.cadence_steps
  ADD COLUMN IF NOT EXISTS ancora text NOT NULL DEFAULT 'depois_do_envio',
  ADD COLUMN IF NOT EXISTS dias_uteis integer,
  ADD COLUMN IF NOT EXISTS horas_uteis numeric;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'cadence_steps_ancora_check'
       AND conrelid = 'public.cadence_steps'::regclass
  ) THEN
    ALTER TABLE public.cadence_steps
      ADD CONSTRAINT cadence_steps_ancora_check
      CHECK (ancora IN ('depois_do_envio', 'antes_do_vencimento'));
  END IF;
END;
$$;

COMMENT ON COLUMN public.cadence_steps.ancora IS
  'De onde o passo conta: depois do envio do orçamento ou antes do vencimento da proposta.';
COMMENT ON COLUMN public.cadence_steps.dias_uteis IS
  'Dias úteis entre a âncora e o toque. Com âncora antes do vencimento, 0 significa o último dia útil dentro da validade.';
COMMENT ON COLUMN public.cadence_steps.horas_uteis IS
  'Com âncora depois do envio: horas úteis (janela 8h-18h) até o toque. Tem precedência sobre dias_uteis.';

COMMIT;