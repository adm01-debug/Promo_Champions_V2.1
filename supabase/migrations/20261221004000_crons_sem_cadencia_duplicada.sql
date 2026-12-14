-- ---------------------------------------------------------------------------
-- Quatro automacoes rodavam duas vezes pela mesma funcao (achado da auditoria)
-- ---------------------------------------------------------------------------
-- POR QUE
-- A 20261214150000_agenda_crons_automatizacoes_perdidas.sql (aplicada, esta no
-- ledger) agendou uma segunda cadencia para funcoes que ja tinham job, sem que
-- a edge function saiba distinguir periodicidade. Medido em producao:
--
--   jobid  jobname                            schedule     chama
--   254    qbr-generator-daily                30 6 * * *   qbr-generator
--   285    qbr-generator-monthly              0 9 1 * *    qbr-generator   <- sobra
--   286    recompute-stage-baselines-daily    0 4 * * *    recompute-... 
--   259    recompute-stage-baselines-weekly   20 4 * * 1   recompute-...   <- sobra
--   263    send-time-optimizer-daily          0 3 * * *    send-time-...
--   287    send-time-optimizer-weekly         30 5 * * 1   send-time-...   <- sobra
--   288    snapshot-forecast-hourly           15 * * * *   snapshot-forecast
--   257    snapshot-forecast-monthly          0 3 1 * *    snapshot-forecast <- sobra
--
-- Nenhuma das quatro funcoes recebe parametro de periodo nem ramifica por dia:
--   qbr-generator ............... sempre janela de 90 dias (index.ts:55-56)
--   snapshot-forecast ........... sempre o mes corrente (index.ts:50-53)
--   recompute-stage-baselines ... recalcula todas as etapas
--   send-time-optimizer ......... recalcula todas as janelas
-- Ou seja: a cadencia extra executa exatamente o mesmo trabalho, pagando a
-- invocacao e a leitura de banco de novo. Os jobs "monthly" nunca chegaram a
-- rodar (1o dia do mes ainda nao chegou) e os "weekly" rodaram em duplicidade
-- com o diario no mesmo dia (segunda 04:00 e 04:20; 03:00 e 05:30).
--
-- O QUE MUDA
-- Remove so a cadencia redundante, mantendo a mais frequente de cada funcao:
--   qbr-generator ............... fica o diario   (254)
--   recompute-stage-baselines ... fica o diario   (286)
--   send-time-optimizer ......... fica o diario   (263)
--   snapshot-forecast ........... fica o horario  (288)
-- Nada de funcionalidade se perde: nenhuma funcao deixa de ser chamada.
-- Reversao trivial: reagendar com cron.schedule no mesmo jobname.
-- ---------------------------------------------------------------------------
DO $cron$
DECLARE
  v_remover text[] := ARRAY[
    'qbr-generator-monthly',            -- coberta por qbr-generator-daily
    'recompute-stage-baselines-weekly', -- coberta por recompute-stage-baselines-daily
    'send-time-optimizer-weekly',       -- coberta por send-time-optimizer-daily
    'snapshot-forecast-monthly'         -- coberta por snapshot-forecast-hourly
  ];
  v_nome text;
BEGIN
  FOREACH v_nome IN ARRAY v_remover LOOP
    PERFORM cron.unschedule(v_nome)
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_nome);
  END LOOP;
END;
$cron$;
