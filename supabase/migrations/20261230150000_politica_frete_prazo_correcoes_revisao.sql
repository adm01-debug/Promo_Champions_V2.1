-- Correções da revisão do coordenador (mural 14/12 21:14) na política de frete e prazo.
-- types-drift: pre-migration (types.ts ja declara comercial_politica*, comercial_avaliacao, comercial_excecao e o papel coordenador_comercial).
-- Regras do dono: nada é apagado (arquivar, não excluir); a avaliação nasce só dentro
-- das funções; exceção tem dono e histórico; regra com margem/markup não é lida pelo
-- vendedor — ele recebe o resultado pela função. Coordenador Comercial gere a política.

BEGIN;

-- 1. Papel Coordenador Comercial: precisa existir no enum para ser atribuído.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'coordenador_comercial';

CREATE OR REPLACE FUNCTION public.pode_gerir_politica_comercial(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT COALESCE(_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles ur
     WHERE ur.user_id = _user_id
       AND ur.role::text IN ('admin', 'manager', 'coordenador_comercial')
  ), false);
$$;

COMMENT ON FUNCTION public.pode_gerir_politica_comercial(uuid) IS
  'Quem cria, edita, publica e arquiva a política de frete e prazo: admin, gestor e Coordenador Comercial.';

REVOKE ALL ON FUNCTION public.pode_gerir_politica_comercial(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_gerir_politica_comercial(uuid) TO authenticated, service_role;

-- 2. Nada é excluído: arquivar. Gatilho recusa DELETE nas tabelas de regra.
ALTER TABLE public.comercial_politica
  ADD COLUMN IF NOT EXISTS arquivada_em timestamptz,
  ADD COLUMN IF NOT EXISTS arquivada_por uuid,
  ADD COLUMN IF NOT EXISTS arquivada_motivo text;

CREATE OR REPLACE FUNCTION public.recusar_exclusao_regra_comercial()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF current_setting('champions.permite_exclusao_regra_comercial', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'regra_comercial_nao_se_exclui_arquive'
    USING HINT = 'Marque situacao = arquivada (ou arquivada_em): o histórico e as versões ficam.';
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_politica_sem_exclusao ON public.comercial_politica;
CREATE TRIGGER trg_comercial_politica_sem_exclusao
  BEFORE DELETE ON public.comercial_politica
  FOR EACH ROW EXECUTE FUNCTION public.recusar_exclusao_regra_comercial();

DROP TRIGGER IF EXISTS trg_comercial_versao_sem_exclusao ON public.comercial_politica_versao;
CREATE TRIGGER trg_comercial_versao_sem_exclusao
  BEFORE DELETE ON public.comercial_politica_versao
  FOR EACH ROW EXECUTE FUNCTION public.recusar_exclusao_regra_comercial();

DROP TRIGGER IF EXISTS trg_comercial_pico_sem_exclusao ON public.comercial_periodo_pico;
CREATE TRIGGER trg_comercial_pico_sem_exclusao
  BEFORE DELETE ON public.comercial_periodo_pico
  FOR EACH ROW EXECUTE FUNCTION public.recusar_exclusao_regra_comercial();

-- Versão aponta para a política com RESTRICT (era CASCADE).
ALTER TABLE public.comercial_politica_versao
  DROP CONSTRAINT IF EXISTS comercial_politica_versao_politica_id_fkey;
ALTER TABLE public.comercial_politica_versao
  ADD CONSTRAINT comercial_politica_versao_politica_id_fkey
  FOREIGN KEY (politica_id) REFERENCES public.comercial_politica(id) ON DELETE RESTRICT;

-- 3. Leitura das regras só para quem gere: as regras carregam margem e markup,
--    o vendedor recebe o resultado calculado pela função.
DROP POLICY IF EXISTS comercial_politica_select ON public.comercial_politica;
CREATE POLICY comercial_politica_select ON public.comercial_politica
  FOR SELECT TO authenticated USING (public.pode_gerir_politica_comercial(auth.uid()));

DROP POLICY IF EXISTS comercial_versao_select ON public.comercial_politica_versao;
CREATE POLICY comercial_versao_select ON public.comercial_politica_versao
  FOR SELECT TO authenticated USING (public.pode_gerir_politica_comercial(auth.uid()));

DROP POLICY IF EXISTS comercial_pico_select ON public.comercial_periodo_pico;
CREATE POLICY comercial_pico_select ON public.comercial_periodo_pico
  FOR SELECT TO authenticated USING (public.pode_gerir_politica_comercial(auth.uid()));

-- Escrita por comando explícito: sem FOR ALL e sem DELETE.
DROP POLICY IF EXISTS comercial_politica_write ON public.comercial_politica;
CREATE POLICY comercial_politica_insert ON public.comercial_politica
  FOR INSERT TO authenticated WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));
CREATE POLICY comercial_politica_update ON public.comercial_politica
  FOR UPDATE TO authenticated
  USING (public.pode_gerir_politica_comercial(auth.uid()))
  WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));

DROP POLICY IF EXISTS comercial_versao_write ON public.comercial_politica_versao;
CREATE POLICY comercial_versao_insert ON public.comercial_politica_versao
  FOR INSERT TO authenticated WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));
CREATE POLICY comercial_versao_update ON public.comercial_politica_versao
  FOR UPDATE TO authenticated
  USING (public.pode_gerir_politica_comercial(auth.uid()))
  WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));

DROP POLICY IF EXISTS comercial_pico_write ON public.comercial_periodo_pico;
CREATE POLICY comercial_pico_insert ON public.comercial_periodo_pico
  FOR INSERT TO authenticated WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));
CREATE POLICY comercial_pico_update ON public.comercial_periodo_pico
  FOR UPDATE TO authenticated
  USING (public.pode_gerir_politica_comercial(auth.uid()))
  WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));

-- 4. Avaliação sem regra publicada também é avaliação: o resultado "a combinar" /
--    "a confirmar" grava a trilha com versao_id nulo (era NOT NULL e estourava).
ALTER TABLE public.comercial_politica_avaliacao
  ALTER COLUMN versao_id DROP NOT NULL;

-- 5. Trilha de avaliação não é forjável: só nasce dentro de frete_politica_avaliar /
--    prazo_politica_avaliar (SECURITY DEFINER). Sai o INSERT direto de authenticated.
DROP POLICY IF EXISTS comercial_avaliacao_insert ON public.comercial_politica_avaliacao;
REVOKE INSERT ON public.comercial_politica_avaliacao FROM authenticated;

DROP POLICY IF EXISTS comercial_avaliacao_select ON public.comercial_politica_avaliacao;
CREATE POLICY comercial_avaliacao_select ON public.comercial_politica_avaliacao
  FOR SELECT TO authenticated
  USING (solicitado_por = auth.uid() OR public.pode_gerir_politica_comercial(auth.uid()));

-- 6. Exceção tem dono e histórico de acréscimo.
DROP POLICY IF EXISTS comercial_excecao_select ON public.comercial_excecao;
CREATE POLICY comercial_excecao_select ON public.comercial_excecao
  FOR SELECT TO authenticated
  USING (solicitado_por = auth.uid() OR public.pode_gerir_politica_comercial(auth.uid()));

DROP POLICY IF EXISTS comercial_excecao_insert ON public.comercial_excecao;
CREATE POLICY comercial_excecao_insert ON public.comercial_excecao
  FOR INSERT TO authenticated
  WITH CHECK (solicitado_por = auth.uid() AND COALESCE(decisao, 'pendente') = 'pendente');

DROP POLICY IF EXISTS comercial_excecao_update ON public.comercial_excecao;
CREATE POLICY comercial_excecao_update ON public.comercial_excecao
  FOR UPDATE TO authenticated
  USING (public.pode_gerir_politica_comercial(auth.uid()))
  WITH CHECK (public.pode_gerir_politica_comercial(auth.uid()));

CREATE TABLE IF NOT EXISTS public.comercial_excecao_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  excecao_id uuid NOT NULL REFERENCES public.comercial_excecao(id) ON DELETE RESTRICT,
  acao text NOT NULL CHECK (acao IN ('decidida', 'alterada', 'excluida')),
  antes jsonb,
  depois jsonb,
  por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comercial_excecao_historico ON public.comercial_excecao_historico (excecao_id, em DESC);

CREATE OR REPLACE FUNCTION public.registrar_historico_excecao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  INSERT INTO public.comercial_excecao_historico (excecao_id, acao, antes, depois, por)
  VALUES (
    COALESCE(NEW.id, OLD.id),
    CASE
      WHEN TG_OP = 'DELETE' THEN 'excluida'
      WHEN OLD.decisao IS DISTINCT FROM NEW.decisao THEN 'decidida'
      ELSE 'alterada' END,
    to_jsonb(OLD),
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
    auth.uid()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_excecao_historico ON public.comercial_excecao;
CREATE TRIGGER trg_comercial_excecao_historico
  AFTER UPDATE OR DELETE ON public.comercial_excecao
  FOR EACH ROW EXECUTE FUNCTION public.registrar_historico_excecao();

CREATE OR REPLACE FUNCTION public.recusar_edicao_historico_excecao()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RAISE EXCEPTION 'historico_de_excecao_so_cresce';
END;
$$;

DROP TRIGGER IF EXISTS trg_comercial_excecao_historico_append_only ON public.comercial_excecao_historico;
CREATE TRIGGER trg_comercial_excecao_historico_append_only
  BEFORE UPDATE OR DELETE ON public.comercial_excecao_historico
  FOR EACH ROW EXECUTE FUNCTION public.recusar_edicao_historico_excecao();

ALTER TABLE public.comercial_excecao_historico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS comercial_excecao_historico_select ON public.comercial_excecao_historico;
CREATE POLICY comercial_excecao_historico_select ON public.comercial_excecao_historico
  FOR SELECT TO authenticated
  USING (public.pode_gerir_politica_comercial(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.comercial_excecao e
     WHERE e.id = excecao_id AND e.solicitado_por = auth.uid()));

GRANT SELECT ON public.comercial_excecao_historico TO authenticated;
GRANT ALL ON public.comercial_excecao_historico TO service_role;

-- 7. Publicar e criar versão passam a aceitar o Coordenador Comercial.
CREATE OR REPLACE FUNCTION public.comercial_politica_publicar(_versao_id uuid)
RETURNS public.comercial_politica_versao
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v public.comercial_politica_versao;
BEGIN
  IF NOT public.pode_gerir_politica_comercial(auth.uid()) THEN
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

CREATE OR REPLACE FUNCTION public.comercial_politica_nova_versao(_politica_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_pol public.comercial_politica;
  v_ultima public.comercial_politica_versao;
  v_novo uuid;
BEGIN
  IF NOT public.pode_gerir_politica_comercial(auth.uid()) THEN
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

REVOKE ALL ON FUNCTION public.comercial_politica_publicar(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.comercial_politica_nova_versao(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.comercial_politica_publicar(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_politica_nova_versao(uuid) TO authenticated, service_role;

COMMIT;
