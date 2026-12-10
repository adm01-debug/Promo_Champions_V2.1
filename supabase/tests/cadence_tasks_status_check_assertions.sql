-- pre-migration: SELECT CASE WHEN EXISTS (
--   SELECT 1 FROM pg_constraint c
--   JOIN pg_class t ON t.oid = c.conrelid
--   WHERE t.relname = 'cadence_tasks' AND c.conname = 'cadence_tasks_status_check'
--     AND pg_get_constraintdef(c.oid) LIKE '%processing%'
-- ) THEN 1 ELSE 0 END
--
-- EX-05: claim_pending_cadence_tasks grava 'processing' e a edge
-- process-cadence-tasks grava 'failed' em cadence_tasks.status. A CHECK
-- original (pending/completed/skipped) nunca foi ampliada para aceitar os
-- dois. Este teste trava a regressão: falha se a CHECK voltar a excluir
-- qualquer um dos cinco valores que o código hoje grava ou pode gravar.
DO $$
DECLARE
  v_def text;
BEGIN
  SELECT pg_get_constraintdef(c.oid) INTO v_def
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
   WHERE t.relname = 'cadence_tasks' AND c.conname = 'cadence_tasks_status_check';

  IF v_def IS NULL THEN
    RAISE EXCEPTION 'cadence_tasks_status_check não existe mais — claim_pending_cadence_tasks ficaria sem nenhuma validação de status';
  END IF;

  IF position('processing' IN v_def) = 0 THEN
    RAISE EXCEPTION 'cadence_tasks_status_check não aceita ''processing'' — claim_pending_cadence_tasks (RPC do processador de cadência) voltaria a falhar em todo claim';
  END IF;

  IF position('failed' IN v_def) = 0 THEN
    RAISE EXCEPTION 'cadence_tasks_status_check não aceita ''failed'' — process-cadence-tasks (edge) voltaria a falhar ao registrar erro de envio';
  END IF;

  IF position('pending' IN v_def) = 0 OR position('completed' IN v_def) = 0 OR position('skipped' IN v_def) = 0 THEN
    RAISE EXCEPTION 'cadence_tasks_status_check perdeu um dos três valores originais (pending/completed/skipped)';
  END IF;

  RAISE NOTICE 'cadence_tasks_status_check OK: %', v_def;
END $$;
