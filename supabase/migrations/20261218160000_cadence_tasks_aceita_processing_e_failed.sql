-- EX-05 (anexo ANDAMENTO-EXECUCAO.md do manual do ecossistema): a CHECK
-- original de public.cadence_tasks.status (20251213122333) só aceita
-- 'pending', 'completed', 'skipped'. Nenhuma migration posterior ampliou
-- esse conjunto. Mas:
--   * public.claim_pending_cadence_tasks (20260718000003) grava
--     status = 'processing' ao reivindicar uma tarefa para a edge
--     process-cadence-tasks;
--   * a própria edge (supabase/functions/process-cadence-tasks/index.ts)
--     grava status = 'failed' quando o envio falha (taskOutcomes, linhas
--     299/367/376, persistido no UPDATE em lote da "Phase 2").
-- Qualquer UPDATE para 'processing' ou 'failed' viola a CHECK atual
-- (cadence_tasks_status_check, nome padrão do Postgres para CHECK inline
-- sem nome) e falha. Sem 'processing' setado, claim_pending_cadence_tasks
-- nunca reivindica nada: o motor de cadência automática não processa
-- nenhuma tarefa agendada.
--
-- Esta migration só amplia o conjunto aceito para incluir os dois valores
-- que o próprio código já grava — não remove nenhum valor existente, não
-- altera dado nenhum (DROP + ADD CONSTRAINT em coluna já populada só
-- revalida as linhas existentes, que continuam em pending/completed/skipped
-- hoje).
ALTER TABLE public.cadence_tasks
  DROP CONSTRAINT IF EXISTS cadence_tasks_status_check;

ALTER TABLE public.cadence_tasks
  ADD CONSTRAINT cadence_tasks_status_check
  CHECK (status IN ('pending', 'processing', 'completed', 'skipped', 'failed'));
