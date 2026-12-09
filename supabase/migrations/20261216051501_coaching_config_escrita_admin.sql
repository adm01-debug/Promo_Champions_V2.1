-- Coaching: admin passa a configurar scorecard, benchmarks e gatilhos pela tela.
--
-- CAUSA (lida no schema, 2026-12-09)
--   public.coaching_scorecard_config e public.call_intelligence_triggers so tinham a
--   policy de SELECT (qualquer authenticated). Sem policy de escrita, a tela de
--   configuracao do admin nao conseguia gravar nada. public.call_metric_benchmarks
--   ja tem ALL para admin e nao muda aqui.
--
-- CONSERTO
--   (1) policy ALL para admin (has_role) nas duas tabelas; leitura continua igual.
--   (2) updated_at + trigger padrao nas duas (convencao do repo).
--   (3) CHECK de peso 0..100, NOT VALID: nao reprova linha antiga, so valida o que entrar.
--
-- NAO MUDA: nenhuma coluna existente, nenhum dado, nenhum grant.
-- Idempotente.

ALTER TABLE public.coaching_scorecard_config
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.call_intelligence_triggers
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS update_coaching_scorecard_config_updated_at ON public.coaching_scorecard_config;
CREATE TRIGGER update_coaching_scorecard_config_updated_at
  BEFORE UPDATE ON public.coaching_scorecard_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_call_intelligence_triggers_updated_at ON public.call_intelligence_triggers;
CREATE TRIGGER update_call_intelligence_triggers_updated_at
  BEFORE UPDATE ON public.call_intelligence_triggers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.coaching_scorecard_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_intelligence_triggers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS coaching_scorecard_config_admin_write ON public.coaching_scorecard_config;
CREATE POLICY coaching_scorecard_config_admin_write ON public.coaching_scorecard_config
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS call_intelligence_triggers_admin_write ON public.call_intelligence_triggers;
CREATE POLICY call_intelligence_triggers_admin_write ON public.call_intelligence_triggers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'coaching_scorecard_config_weight_range'
      AND conrelid = 'public.coaching_scorecard_config'::regclass
  ) THEN
    ALTER TABLE public.coaching_scorecard_config
      ADD CONSTRAINT coaching_scorecard_config_weight_range
      CHECK (weight IS NULL OR weight BETWEEN 0 AND 100) NOT VALID;
  END IF;
END $$;
