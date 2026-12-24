-- Etapa 083: troca o limiar de alerta de ponto flutuante para decimal.
-- sdr_alert_configs.threshold_value guarda limiares de porcentagem (ex.: 40 = 40%)
-- usados em comparações de métricas de SDR. double precision introduz erro de
-- ponto flutuante nessas comparações; numeric(15,2) remove o risco e tem precisão
-- suficiente, já que os valores usados hoje (rejection_rate, no_answer_rate,
-- low_activity) são inteiros/percentuais, nunca frações 0-1.
ALTER TABLE public.sdr_alert_configs
  ALTER COLUMN threshold_value TYPE numeric(15,2);
