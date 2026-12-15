-- Correções da revisão do coordenador (mural 14/12 20:58) e regras do dono:
-- nada é excluído (arquivar em vez de apagar), papel Coordenador Comercial também
-- gere cadência, passo com âncora "antes do vencimento" e contagem em dias/horas
-- úteis pelo calendário do Departamento Pessoal (kit do motor, fonte única).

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

-- 5. Calendário: NÃO se duplica aqui. A conta única de horas/dias úteis do
--    ecossistema é o kit `_shared/calendario-horas-uteis.ts` (RB-043), que lê
--    os feriados da edge `calendario-api` do DP V3 e roda no motor de cadência.
--    Uma segunda conta em SQL (expediente fixo 08-18 e tabela de feriados
--    alimentada à mão) daria dois horários diferentes para o mesmo toque.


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