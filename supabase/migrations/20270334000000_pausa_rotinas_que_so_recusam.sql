-- Duas rotinas agendadas terminam sempre em recusa. Ficam pausadas (active = false);
-- nada e apagado, e religar e o mesmo comando com active := true.
--
--   * winloss-webhook-dispatcher-5min: a funcao exige um evento no corpo e o cron nao
--     manda. Ja tinha saido em 20261209030000 e voltou em 20261214150000. Quem entrega
--     a fila e winloss-webhook-drain-5min, que segue ativa. Medido em 26/12/2026: 72
--     respostas 400 em 6 h, todas dela.
--   * generate-executive-briefing-daily: a funcao so aceita usuario logado (401 todo
--     dia). Aceitar o cron passaria a gastar IA paga sozinha: fica parada ate a decisao.
--
-- As demais recusas (401) sao corrigidas no codigo das funcoes, nesta mesma entrega.

DO $cron$
DECLARE
  r record;
BEGIN
  IF to_regclass('cron.job') IS NULL THEN
    RETURN;
  END IF;
  FOR r IN
    SELECT jobid FROM cron.job
     WHERE active
       AND jobname IN ('winloss-webhook-dispatcher-5min', 'generate-executive-briefing-daily')
  LOOP
    PERFORM cron.alter_job(job_id := r.jobid, active := false);
  END LOOP;
END
$cron$;
