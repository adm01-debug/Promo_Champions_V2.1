-- F2745: docs/DEAD_TABLES.md:66-69 afirma que cron_failure_alerts ganhou
-- politica de retencao no pacote de 2026-10-01, mas
-- 20261001151000_log_retention_indexes_and_purge.sql:99-117 insere 17 tabelas
-- e nao inclui cron_failure_alerts.
--
-- Medido em producao (2026-12-04): data_retention_policies tem 17 linhas,
-- nenhuma para cron_failure_alerts; public.cron_failure_alerts tem 1.828
-- linhas desde 2026-07-12 e cresce ~1/dia (um alerta por cron com falha).
--
-- fn_apply_data_retention() (cron data-retention-purge-daily) purga em lotes
-- de 10k por politica, pulando tabela/coluna ausente. Só falta a linha.
-- Janela de 365 dias = alerta de falha de cron continua auditavel por 1 ano.

INSERT INTO public.data_retention_policies (table_name, ts_column, retention_days, enabled, notes)
SELECT 'cron_failure_alerts', 'created_at', 365, true,
       'Alerta de falha de cron auditavel por 1 ano (F2745).'
WHERE NOT EXISTS (
  SELECT 1 FROM public.data_retention_policies WHERE table_name = 'cron_failure_alerts'
);