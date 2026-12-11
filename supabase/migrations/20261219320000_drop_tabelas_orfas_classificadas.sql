-- ============================================================================
-- Remove as 22 tabelas classificadas "Apagar" em docs/DEAD_TABLES.md, seção D
-- (etapa 206 do plano de QA, medidas em 2026-11-12, classificadas em
-- 2026-11-24). Critério: 0 linhas, sem produtor (function/trigger/cron) e
-- sem leitor em src/, supabase/functions/ ou tests/.
--
-- NÃO MERGEAR SEM CONFIRMAR O ROW COUNT EM PRODUÇÃO PRIMEIRO.
-- O procedimento que o próprio repo se deu (DEAD_TABLES.md, seção C) exige
-- 30 dias de observação antes do DROP; a classificação é de 24/11/2026.
-- Esta migration tem uma guarda que aborta se qualquer uma ganhou linha
-- desde a medição — mas só roda quando alguém a aplicar. Verificação real
-- pendente: PAT do Supabase inválido nesta sessão, sem acesso a produção.
--
-- DEPENDÊNCIA ENCONTRADA (não estava na classificação original de 24/11):
-- public.buying_signals.company_id tem FK para
-- enriched_company_intelligence(id) ON DELETE CASCADE. buying_signals está
-- em uso real (src/components/conversation-intelligence/*, src/hooks/
-- conversation-intelligence/*, supabase/functions/analyze-conversation),
-- mas company_id nunca é lido nem escrito por nenhum desses consumidores
-- (grep confirmou zero ocorrência da coluna fora do schema) — coluna morta
-- com FK órfã. O DROP da tabela-pai remove só essa constraint via CASCADE;
-- buying_signals e suas linhas não são tocadas.
--
-- Ordem de DROP: filhas antes das pais onde há FK interna ao próprio lote
-- (experiment_assignments -> experiment_variants/experiments).
--
-- RISCO
-- Irreversível. Nenhuma das 22 tem escritor interno (function/trigger/cron)
-- nem leitor em código de aplicação, mas um job externo (n8n, ferramenta de
-- integração) poderia escrever sem deixar rastro no repo — por isso a guarda
-- abaixo e por isso o procedimento pede observação antes do merge.
-- ============================================================================

DO $$
DECLARE
  v_tabela text;
  v_count bigint;
  v_com_linhas text[] := ARRAY[]::text[];
BEGIN
  FOR v_tabela IN SELECT unnest(ARRAY[
    'ab_tests', 'ai_sales_insights', 'cadence_advanced_stats',
    'call_intelligence_triggers', 'call_metric_benchmarks', 'cohort_analyses',
    'critical_moment_notifications', 'deal_risk_signals',
    'enriched_company_intelligence', 'experiment_assignments',
    'experiment_variants', 'experiments', 'mql_qualifications',
    'pipeline_inspections', 'pricing_rules', 'product_stock_log',
    'product_usage_events', 'race_user_preferences',
    'salesperson_performance_telemetry', 'sdr_performance_settings',
    'win_calibration_buckets', 'win_probability_deal_calibrations'
  ])
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', v_tabela) INTO v_count;
    IF v_count > 0 THEN
      v_com_linhas := array_append(v_com_linhas, v_tabela || '=' || v_count);
    END IF;
  END LOOP;

  IF array_length(v_com_linhas, 1) > 0 THEN
    RAISE EXCEPTION 'abortado: tabela(s) com linhas desde a classificacao de 24/11/2026: %',
      array_to_string(v_com_linhas, ', ');
  END IF;
END $$;

DROP TABLE IF EXISTS public.experiment_assignments;
DROP TABLE IF EXISTS public.experiment_variants;
DROP TABLE IF EXISTS public.experiments;
DROP TABLE IF EXISTS public.enriched_company_intelligence CASCADE;
DROP TABLE IF EXISTS public.ab_tests;
DROP TABLE IF EXISTS public.ai_sales_insights;
DROP TABLE IF EXISTS public.cadence_advanced_stats;
DROP TABLE IF EXISTS public.call_intelligence_triggers;
DROP TABLE IF EXISTS public.call_metric_benchmarks;
DROP TABLE IF EXISTS public.cohort_analyses;
DROP TABLE IF EXISTS public.critical_moment_notifications;
DROP TABLE IF EXISTS public.deal_risk_signals;
DROP TABLE IF EXISTS public.mql_qualifications;
DROP TABLE IF EXISTS public.pipeline_inspections;
DROP TABLE IF EXISTS public.pricing_rules;
DROP TABLE IF EXISTS public.product_stock_log;
DROP TABLE IF EXISTS public.product_usage_events;
DROP TABLE IF EXISTS public.race_user_preferences;
DROP TABLE IF EXISTS public.salesperson_performance_telemetry;
DROP TABLE IF EXISTS public.sdr_performance_settings;
DROP TABLE IF EXISTS public.win_calibration_buckets;
DROP TABLE IF EXISTS public.win_probability_deal_calibrations;
