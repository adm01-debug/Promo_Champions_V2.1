-- scheduled_report_runs: registrar a ENTREGA, não só a geração do arquivo.
--
-- POR QUE
--
-- `supabase/functions/scheduled-reports-runner/index.ts` gerava o relatório,
-- subia o arquivo no bucket `report-snapshots`, gravava
-- `status = 'success'` e atualizava `last_run_at` — e **nunca usava o campo
-- `recipients`** do agendamento. Quem cadastrava três e-mails via "sucesso" em
-- toda execução e não recebia nada, para sempre; o arquivo ficava num bucket
-- que a pessoa não sabe abrir.
--
-- A function passa a enviar por e-mail (link assinado de 7 dias, via
-- send-transactional-email, que já aplica supressão e auditoria de entrega).
-- Para "sucesso" voltar a significar algo, a execução precisa guardar o que
-- aconteceu com o envio:
--
--   recipients_sent  quantos e-mails saíram
--   delivery_error   motivo, quando algum não saiu
--
-- Sem essas colunas, uma falha de envio sumiria do mesmo jeito que a ausência
-- de envio sumia antes.
--
-- Verificação depois de aplicar:
--   SELECT column_name, data_type, is_nullable FROM information_schema.columns
--    WHERE table_schema='public' AND table_name='scheduled_report_runs'
--      AND column_name IN ('recipients_sent','delivery_error');

ALTER TABLE public.scheduled_report_runs
  ADD COLUMN IF NOT EXISTS recipients_sent integer,
  ADD COLUMN IF NOT EXISTS delivery_error  text;

COMMENT ON COLUMN public.scheduled_report_runs.recipients_sent IS
  'Quantos e-mails de entrega saíram nesta execução. NULL = execução anterior à entrega por e-mail (20261202110000); 0 com delivery_error = tentou e falhou; 0 sem erro = agendamento sem destinatário.';
COMMENT ON COLUMN public.scheduled_report_runs.delivery_error IS
  'Motivo da falha de entrega, por destinatário (amostra de até 5). NULL = nada falhou.';
