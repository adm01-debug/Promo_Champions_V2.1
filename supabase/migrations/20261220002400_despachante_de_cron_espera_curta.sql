-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261220002400'
-- name='20261220002400_despachante_de_cron_espera_curta', com `statements`
-- NULL (texto original da migration não ficou gravado). Este arquivo
-- documenta o estado atual via introspecção do catálogo ao vivo (cron.job,
-- public.internal_edge_job_allowlist), confirmado em 2026-12-13. Não foi
-- possível recuperar o DDL textual original.
--
-- OBJETOS IDENTIFICADOS:
--   * public.internal_edge_job_allowlist tem a linha function_name =
--     'error-log-alerter' (SSOT consultada por trigger_internal_edge_job,
--     existente desde 20261209015000_allowlist_de_cron_vira_tabela.sql — a
--     tabela não é recriada aqui, só a linha).
--   * cron.job tem o job 'error-log-alerter-10min', schedule '*/10 * * * *'
--     (espera curta: dispara a cada 10 minutos), command
--     "SELECT public.trigger_internal_edge_job('error-log-alerter');" — ou
--     seja, o despachante genérico (trigger_internal_edge_job, com
--     apikey/Authorization/X-Cron-Secret) a cada 10 min, não net.http_post
--     cru.
-- Nenhum dos dois nomes aparece em nenhum outro arquivo do repo — são a
-- adição desta migration. O par tabela error_log_alerts + RPCs
-- fn_admin_get_new_error_logs/fn_admin_mark_error_logs_alerted (o que o
-- 'error-log-alerter' lê/grava) já foi reconciliado em
-- 20261220000800_alerter_de_error_logs.sql; esta versão é só a parte de
-- agendamento/autorização do cron que dispara aquela edge function.
--
-- Idempotente: INSERT ... ON CONFLICT DO NOTHING na allowlist;
-- unschedule + schedule no cron (mesmo padrão usado em
-- 20261204020000_cron_deal_risk_passa_pelo_dispatcher.sql).

INSERT INTO public.internal_edge_job_allowlist (function_name, note)
VALUES ('error-log-alerter', 'Etapa 151: lê error_logs e escala erros críticos aos admins')
ON CONFLICT (function_name) DO NOTHING;

DO $$
BEGIN
  PERFORM cron.unschedule('error-log-alerter-10min')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'error-log-alerter-10min');
END;
$$;

SELECT cron.schedule(
  'error-log-alerter-10min',
  '*/10 * * * *',
  $cron$SELECT public.trigger_internal_edge_job('error-log-alerter');$cron$
);

-- Trava: o comando do job precisa passar pelo despachante genérico. Se
-- alguém recriar o job com net.http_post direto, ele deixa de autenticar
-- (sem X-Cron-Secret) e a edge function passa a responder 401 em todo
-- disparo — mesma falha já vista e corrigida no deal-risk-digest-daily.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'error-log-alerter-10min'
      AND command LIKE '%trigger_internal_edge_job%'
  ) THEN
    RAISE EXCEPTION 'error-log-alerter-10min precisa usar trigger_internal_edge_job';
  END IF;
END;
$$;
