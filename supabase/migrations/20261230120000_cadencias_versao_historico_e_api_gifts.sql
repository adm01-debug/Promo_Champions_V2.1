-- types-drift: pre-migration
-- Gestão de cadências (TAREFA do coordenador, 14/12/2026):
-- versão a cada edição, histórico append-only de quem mudou o quê, condições de
-- parada configuráveis, janela de horário permitida e porta de leitura para o
-- Promo Gifts montar a lista de cadências ativas na tela de envio.

BEGIN;

-- 1. Configuração da cadência: versão, origem, parada e janela de envio.
ALTER TABLE public.cadences
  ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS origem_id uuid REFERENCES public.cadences(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS stop_on_reply boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS stop_on_won boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS stop_on_lost boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS stop_on_unsubscribe boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allowed_start time NOT NULL DEFAULT '08:00',
  ADD COLUMN IF NOT EXISTS allowed_end time NOT NULL DEFAULT '18:00',
  ADD COLUMN IF NOT EXISTS allowed_weekdays smallint[] NOT NULL DEFAULT '{1,2,3,4,5}',
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Sao_Paulo';

COMMENT ON COLUMN public.cadences.version IS
  'Contador de versão. Cada edição da cadência ou dos seus passos cria uma versão nova em cadence_versions.';
COMMENT ON COLUMN public.cadences.origem_id IS
  'Cadência que originou esta por duplicação ou versionamento.';
COMMENT ON COLUMN public.cadences.allowed_weekdays IS
  'Dias permitidos para envio: 1 = segunda ... 7 = domingo (ISO).';
COMMENT ON COLUMN public.cadences.stop_on_reply IS
  'Para a cadência do orçamento quando o cliente responde.';

-- 2. Histórico append-only.
CREATE TABLE IF NOT EXISTS public.cadence_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cadence_id uuid NOT NULL REFERENCES public.cadences(id) ON DELETE CASCADE,
  version integer NOT NULL,
  change_kind text NOT NULL
    CHECK (change_kind IN ('criacao', 'edicao', 'duplicacao', 'ativacao', 'desativacao')),
  snapshot jsonb NOT NULL,
  changed_by uuid,
  changed_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cadence_versions_cadence
  ON public.cadence_versions (cadence_id, created_at DESC);

COMMENT ON TABLE public.cadence_versions IS
  'Histórico de versões das cadências. Só recebe acréscimo: UPDATE e DELETE são bloqueados por gatilho.';

ALTER TABLE public.cadence_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins e gestores leem o historico de cadencias" ON public.cadence_versions;
CREATE POLICY "Admins e gestores leem o historico de cadencias"
  ON public.cadence_versions FOR SELECT TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

GRANT SELECT ON public.cadence_versions TO authenticated;
GRANT ALL ON public.cadence_versions TO service_role;

-- 3. Gatilhos: cada mudança na cadência ou nos passos vira uma versão.
CREATE OR REPLACE FUNCTION public.bloquear_mudanca_historico_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RAISE EXCEPTION 'historico_de_cadencia_so_aceita_acrescimo';
END;
$$;

DROP TRIGGER IF EXISTS trg_cadence_versions_append_only ON public.cadence_versions;
CREATE TRIGGER trg_cadence_versions_append_only
  BEFORE UPDATE OR DELETE ON public.cadence_versions
  FOR EACH ROW EXECUTE FUNCTION public.bloquear_mudanca_historico_cadencia();

CREATE OR REPLACE FUNCTION public.registrar_versao_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_kind text;
  v_snapshot jsonb;
  v_nome text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_kind := CASE WHEN NEW.origem_id IS NOT NULL THEN 'duplicacao' ELSE 'criacao' END;
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    v_kind := CASE WHEN NEW.is_active THEN 'ativacao' ELSE 'desativacao' END;
  ELSE
    v_kind := 'edicao';
  END IF;

  SELECT jsonb_build_object(
    'cadencia', to_jsonb(NEW),
    'passos', COALESCE((
      SELECT jsonb_agg(to_jsonb(s) - 'singu_variables' ORDER BY s.step_order, s.id)
      FROM public.cadence_steps s WHERE s.cadence_id = NEW.id
    ), '[]'::jsonb)
  ) INTO v_snapshot;

  v_nome := COALESCE(
    nullif(auth.jwt() ->> 'email', ''),
    nullif(auth.jwt() ->> 'sub', '')
  );

  INSERT INTO public.cadence_versions
    (cadence_id, version, change_kind, snapshot, changed_by, changed_by_name)
  VALUES (NEW.id, NEW.version, v_kind, v_snapshot, auth.uid(), v_nome);

  RETURN NULL;
END;
$$;

-- Toda edicao semantica (nome, descricao, ativo, regras) incrementa a versao.
CREATE OR REPLACE FUNCTION public.incrementar_versao_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF (to_jsonb(NEW) - 'version' - 'updated_at')
     IS DISTINCT FROM (to_jsonb(OLD) - 'version' - 'updated_at') THEN
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cadences_incrementa_versao ON public.cadences;
CREATE TRIGGER trg_cadences_incrementa_versao
  BEFORE UPDATE ON public.cadences
  FOR EACH ROW EXECUTE FUNCTION public.incrementar_versao_cadencia();

DROP TRIGGER IF EXISTS trg_cadences_registra_versao ON public.cadences;
CREATE TRIGGER trg_cadences_registra_versao
  AFTER INSERT OR UPDATE ON public.cadences
  FOR EACH ROW EXECUTE FUNCTION public.registrar_versao_cadencia();

-- Passo criado/editado/removido incrementa a versão da cadência; o gatilho acima
-- grava a versão nova com o retrato completo.
CREATE OR REPLACE FUNCTION public.incrementar_versao_cadencia_por_passo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_cadence_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_cadence_id := OLD.cadence_id;
  ELSE
    v_cadence_id := NEW.cadence_id;
  END IF;

  UPDATE public.cadences
     SET version = version + 1,
         updated_at = now()
   WHERE id = v_cadence_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_cadence_steps_nova_versao ON public.cadence_steps;
CREATE TRIGGER trg_cadence_steps_nova_versao
  AFTER INSERT OR UPDATE OR DELETE ON public.cadence_steps
  FOR EACH ROW EXECUTE FUNCTION public.incrementar_versao_cadencia_por_passo();

-- 4. Duplicar cadência com todos os passos.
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
  IF auth.uid() IS NULL OR NOT public.is_admin_or_manager(auth.uid()) THEN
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
    prioridades, encerra_cadencia
  )
  SELECT v_nova, day_number, offset_hours, action_type, title, description,
         template_content, step_order, needs_approval, singu_variables, task_type,
         prioridades, encerra_cadencia
    FROM public.cadence_steps
   WHERE cadence_id = _cadence_id
   ORDER BY step_order;

  RETURN v_nova;
END;
$$;

REVOKE ALL ON FUNCTION public.duplicar_cadencia(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.duplicar_cadencia(uuid, text) TO authenticated, service_role;

-- 5. Porta de leitura para o Promo Gifts: cadências ativas com os passos.
CREATE OR REPLACE FUNCTION public.cadencias_ativas_para_gifts()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'cadence_id', c.id,
    'nome', c.name,
    'descricao', c.description,
    'versao', c.version,
    'tipo', c.cadence_type,
    'horario', jsonb_build_object(
      'inicio', c.allowed_start,
      'fim', c.allowed_end,
      'dias', c.allowed_weekdays,
      'fuso', c.timezone
    ),
    'paradas', jsonb_build_object(
      'respondeu', c.stop_on_reply,
      'ganhou', c.stop_on_won,
      'perdeu', c.stop_on_lost,
      'descadastrou', c.stop_on_unsubscribe
    ),
    'passos', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'ordem', s.step_order,
        'dia', s.day_number,
        'intervalo_horas', s.offset_hours,
        'canal', CASE
          WHEN s.action_type::text = 'email' THEN 'email'
          WHEN s.action_type::text = 'whatsapp' THEN 'whatsapp'
          ELSE 'tarefa'
        END,
        'acao', s.action_type,
        'titulo', s.title,
        'modelo', s.template_content,
        'encerra', s.encerra_cadencia
      ) ORDER BY s.step_order, s.id)
      FROM public.cadence_steps s WHERE s.cadence_id = c.id
    ), '[]'::jsonb)
  ) ORDER BY c.name), '[]'::jsonb)
  FROM public.cadences c
  WHERE c.is_active;
$$;

REVOKE ALL ON FUNCTION public.cadencias_ativas_para_gifts() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cadencias_ativas_para_gifts() TO authenticated, service_role;

COMMIT;
