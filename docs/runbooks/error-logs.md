# Runbook — Erros do front (`error-log-alerter`)

`src/lib/errorTracking.ts` grava em `public.error_logs`. A edge
`error-log-alerter` roda a cada 10 min (`error-log-alerter-10min`), agrupa
reincidências, cria notificação em `notifications` para os admins e escala por
Slack/e-mail quando a severidade é `critical`/`fatal`.

## Como o alerta é decidido

- Reincidência: mensagens que só diferem em id/uuid/número caem no mesmo grupo
  (`supabase/functions/_shared/error-log-aggregate.ts`).
- Alerta se o grupo tem **≥ 5 ocorrências** (`ERROR_LOG_ALERT_THRESHOLD`) **ou**
  severidade `critical`/`fatal` com uma ocorrência só.
- Máximo de 10 grupos por tick, ordenados por volume.
- Dedupe: `public.error_log_alerts` guarda o que já virou alerta; o erro não
  volta a alertar.

## Diagnóstico

1. O que chegou e ainda não alertou:
   ```sql
   SELECT count(*) FROM public.fn_admin_get_new_error_logs(60);
   ```
2. Reincidências dos últimos 60 min (agrupadas no app):
   ```sql
   SELECT severity, component, count(*), min(created_at), max(created_at)
   FROM public.error_logs
   WHERE created_at > now() - interval '60 minutes'
   GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 20;
   ```
3. O job rodou?
   ```sql
   SELECT jobname, status, return_message, start_time
   FROM cron.job_run_details jrd JOIN cron.job j USING (jobid)
   WHERE j.jobname = 'error-log-alerter-10min'
   ORDER BY start_time DESC LIMIT 10;
   ```
4. `401` no retorno → secret do cron desalinhado (`_internal_secrets.coaching_cron_secret`).
   `access denied` → guarda das RPCs; só `service_role` executa.

## Mitigação

- Grupo barulhento e inofensivo: corrigir a origem no front, ou aumentar
  `ERROR_LOG_ALERT_THRESHOLD` no environment da função.
- Erro que não deve ser registrado: filtrar em `src/lib/errorTracking.ts`
  (não silenciar no banco — a trilha é auditoria).
- Reenvio manual de um tick:
  ```bash
  curl -X POST "$SUPABASE_URL/functions/v1/error-log-alerter" \
    -H "X-Cron-Secret: $COACHING_CRON_SECRET" -H "Content-Type: application/json" -d '{}'
  ```

## Escalação

Severidade crítica dispara `escalateCriticalAlert` → `SLACK_ALERT_WEBHOOK_URL`
e/ou Resend (`RESEND_API_KEY` + `ALERT_FROM_EMAIL`), com fallback para e-mails de
admins do banco. Métricas: `error_logs_new`, `error_log_groups_alerted`,
`error_log_notifications`. Ver `alertas-operacionais.md`.
