-- F4375 (auditoria consolidada 05/12, itens.csv): 11 tabelas têm coluna
-- updated_at mas nenhum gatilho BEFORE UPDATE que a mantenha — ficam com o
-- valor do INSERT para sempre, por mais updates que recebam.
--
-- Lista reproduzida nesta sessão via parsing de supabase/schema.sql (sem
-- acesso a produção — PAT do Supabase inválido): toda tabela com coluna
-- updated_at (172) cruzada contra todo CREATE TRIGGER ... BEFORE UPDATE que
-- chama uma função com 'updated_at' no nome (165) — a diferença são estas 11,
-- confirmado também por grep direto nas 3 nominadas pelo item
-- (app_config, stage_probabilities, data_retention_policies): zero
-- CREATE TRIGGER sobre elas em schema.sql.
--
-- Função reaproveitada: public.update_updated_at_column() — já é o padrão
-- documentado em docs/SCHEMA_CONVENTIONS.md e usado nas outras 165 tabelas
-- (NEW.updated_at = now(); RETURN NEW;), inclusive nas migrations recentes
-- (ex.: 20261216110000_ab_tests_registro_de_decisoes.sql). Nenhuma função
-- nova, nenhuma mudança de schema além do gatilho.
--
-- supabase/schema.sql NÃO foi regenerado nesta migration: a PR #1212
-- (claude/fix-etapa-086-gatilhos-updated-at-261210-0122) já tem um diff
-- aberto nesse mesmo arquivo (remoção de gatilhos duplicados) e as duas
-- mudanças colidiriam linha a linha se eu também o editasse agora
-- (AGENTS.md §5.3: PR aberta no mesmo arquivo → não reescrever por cima).
-- scripts/db/check-schema-sql-fresh.mjs ainda não está plugado em nenhum
-- workflow (confirmado: grep vazio em .github/workflows/*.yml), então isso
-- não quebra o CI — mas schema.sql precisa ser regenerado depois que esta
-- PR e a #1212 estiverem as duas em main, para o arquivo não ficar atrasado
-- de novo.

DROP TRIGGER IF EXISTS trg_internal_secrets_updated_at ON public._internal_secrets;
CREATE TRIGGER trg_internal_secrets_updated_at
  BEFORE UPDATE ON public._internal_secrets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_app_config_updated_at ON public.app_config;
CREATE TRIGGER trg_app_config_updated_at
  BEFORE UPDATE ON public.app_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_bitrix24_sync_logs_updated_at ON public.bitrix24_sync_logs;
CREATE TRIGGER trg_bitrix24_sync_logs_updated_at
  BEFORE UPDATE ON public.bitrix24_sync_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_churn_alert_settings_updated_at ON public.churn_alert_settings;
CREATE TRIGGER trg_churn_alert_settings_updated_at
  BEFORE UPDATE ON public.churn_alert_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_client_churn_alerts_state_updated_at ON public.client_churn_alerts_state;
CREATE TRIGGER trg_client_churn_alerts_state_updated_at
  BEFORE UPDATE ON public.client_churn_alerts_state
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_data_retention_policies_updated_at ON public.data_retention_policies;
CREATE TRIGGER trg_data_retention_policies_updated_at
  BEFORE UPDATE ON public.data_retention_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_geo_access_logs_updated_at ON public.geo_access_logs;
CREATE TRIGGER trg_geo_access_logs_updated_at
  BEFORE UPDATE ON public.geo_access_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_integration_logs_updated_at ON public.integration_logs;
CREATE TRIGGER trg_integration_logs_updated_at
  BEFORE UPDATE ON public.integration_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_rate_limit_logs_updated_at ON public.rate_limit_logs;
CREATE TRIGGER trg_rate_limit_logs_updated_at
  BEFORE UPDATE ON public.rate_limit_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_stage_probabilities_updated_at ON public.stage_probabilities;
CREATE TRIGGER trg_stage_probabilities_updated_at
  BEFORE UPDATE ON public.stage_probabilities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_v4_callback_alert_settings_updated_at ON public.v4_callback_alert_settings;
CREATE TRIGGER trg_v4_callback_alert_settings_updated_at
  BEFORE UPDATE ON public.v4_callback_alert_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
