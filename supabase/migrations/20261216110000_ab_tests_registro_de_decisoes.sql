-- ============================================================================
-- public.ab_tests deixa de ser tabela vazia de 2 colunas: vira o REGISTRO DE
-- DECISÕES de testes (o que se esperava, o que se aprendeu e o que foi decidido),
-- ligado ao experimento (experiments) ou ao teste A/B de cadência
-- (cadence_ab_tests) a que se refere.
--
-- CAUSA: a tabela só tinha id e created_at, sem leitor, escritor ou relação
-- (docs/DEAD_TABLES.md). Decisão do dono: não descartar; dar função real.
--
-- REGRA DE NEGÓCIO
--   * Teste novo nasce sem decisão (decision NULL).
--   * Decidir exige: decision em (adotar, descartar, repetir), aprendizado com pelo
--     menos 10 caracteres e data da decisão. Sem isso o banco recusa.
--   * RLS existente (ALL para admin/gestor) continua valendo; nada muda nela.
-- Idempotente; CHECKs NOT VALID não revalidam as linhas antigas.
-- ============================================================================

ALTER TABLE public.ab_tests
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS hypothesis text,
  ADD COLUMN IF NOT EXISTS primary_metric text,
  ADD COLUMN IF NOT EXISTS experiment_id uuid REFERENCES public.experiments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cadence_ab_test_id uuid REFERENCES public.cadence_ab_tests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS decision text,
  ADD COLUMN IF NOT EXISTS learnings text,
  ADD COLUMN IF NOT EXISTS decided_at timestamptz,
  ADD COLUMN IF NOT EXISTS decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ab_tests_decision_check') THEN
    ALTER TABLE public.ab_tests ADD CONSTRAINT ab_tests_decision_check
      CHECK (decision IS NULL OR decision IN ('adotar', 'descartar', 'repetir')) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ab_tests_decisao_completa_check') THEN
    ALTER TABLE public.ab_tests ADD CONSTRAINT ab_tests_decisao_completa_check
      CHECK (decision IS NULL OR (length(btrim(coalesce(learnings, ''))) >= 10 AND decided_at IS NOT NULL)) NOT VALID;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_ab_tests_experiment ON public.ab_tests (experiment_id) WHERE experiment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ab_tests_cadence_ab_test ON public.ab_tests (cadence_ab_test_id) WHERE cadence_ab_test_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_ab_tests_updated_at ON public.ab_tests;
CREATE TRIGGER trg_ab_tests_updated_at
  BEFORE UPDATE ON public.ab_tests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.ab_tests IS
  'Registro de decisões de testes: hipótese, métrica, aprendizado e decisão (adotar/descartar/repetir), ligado a experiments ou cadence_ab_tests.';
