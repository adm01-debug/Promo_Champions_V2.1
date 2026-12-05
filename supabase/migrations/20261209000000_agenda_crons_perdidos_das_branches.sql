-- Agenda os dois crons que as branches de agente pediam e que nao existem em producao
-- sob nenhum outro nome.
--
-- Origem: feat-crons-customer-success (04/12), feat-cron-qbr-renewal-relatorios (04/12)
-- e feat-crons-functions-sem-agendamento (02/12).
--
-- O cruzamento foi feito por FUNCTION, nao por nome de job: producao tem 43 jobs que
-- passam pelo dispatcher, e varios usam nome diferente do que a branch propunha. Dos
-- seis jobs propostos, quatro ja rodam:
--   qbr-generator            -> qbr-generator-daily            (30 6 * * *)
--   qbr-scheduler            -> qbr-scheduler-daily            (15 6 * * *)
--   recompute-stage-baselines-> recompute-stage-baselines-weekly (20 4 * * 1)
--   send-time-optimizer      -> send-time-optimizer-daily      (0 3 * * *)
-- Criar os nomes da branch criaria DUPLICATA, disparando a mesma function duas vezes.
--
-- Sobram dois que nao existem: helpdesk-sync e renewal-automation. As duas edge
-- functions estao deployadas e as duas ja constam na allowlist de
-- public.trigger_internal_edge_job.
--
-- A trava abaixo e por FUNCTION: falha se algum dos dois aparecer mais de uma vez ou
-- se algum job criado aqui nao passar pelo dispatcher (cron direto volta 401 e fica
-- silencioso).

DO $body$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'helpdesk-sync-daily') THEN
    PERFORM cron.schedule('helpdesk-sync-daily', '35 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('helpdesk-sync');$cmd$);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'renewal-automation-daily') THEN
    PERFORM cron.schedule('renewal-automation-daily', '50 6 * * *',
      $cmd$SELECT public.trigger_internal_edge_job('renewal-automation');$cmd$);
  END IF;
END;
$body$;

-- Trava 1: nenhum dos dois pode estar agendado duas vezes.
DO $body$
DECLARE
  v_dup text;
BEGIN
  SELECT string_agg(fn || '=' || n, ', ') INTO v_dup
  FROM (
    SELECT regexp_replace(command, '.*trigger_internal_edge_job..([a-z0-9-]+).*', '\1') AS fn,
           count(*) AS n
    FROM cron.job
    WHERE command LIKE '%trigger_internal_edge_job%'
    GROUP BY 1
    HAVING count(*) > 1
  ) d
  WHERE fn IN ('helpdesk-sync', 'renewal-automation');

  IF v_dup IS NOT NULL THEN
    RAISE EXCEPTION 'function agendada mais de uma vez: %', v_dup;
  END IF;
END;
$body$;

-- Trava 2: os dois jobs precisam chamar o dispatcher interno.
DO $body$
DECLARE
  v_bad text;
BEGIN
  SELECT string_agg(jobname, ', ') INTO v_bad
  FROM cron.job
  WHERE jobname IN ('helpdesk-sync-daily', 'renewal-automation-daily')
  AND command NOT LIKE '%trigger_internal_edge_job%';

  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'cron sem dispatcher interno: %', v_bad;
  END IF;
END;
$body$;
