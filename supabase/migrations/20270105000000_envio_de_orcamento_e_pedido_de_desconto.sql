-- Envio de orcamento e pedido de desconto.
--
-- 1. auto_enroll_quote_cadence gravava a tarefa com uma prioridade que nao existe
--    em task_priority (low, medium, high, urgent). O envio de orcamento sem
--    cadencia escolhida falhava inteiro. Unica mudanca na funcao: a prioridade.
-- 2. Pedido de desconto nasce so por comercial_desconto_solicitar, que calcula
--    alcada e prazo. Nenhuma tela grava a tabela direto.
-- 3. Excluir um fluxo de aprovacao deixa de levar junto o historico de pedidos e
--    decisoes: a trilha e permanente. A tela ja orienta a desativar.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.auto_enroll_quote_cadence()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_cadence_id uuid;
  v_existing uuid;
  v_salesperson_id uuid;
BEGIN
  IF NOT (
    (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'sent')
    OR (TG_OP = 'INSERT' AND NEW.status = 'sent')
  ) THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_existing
    FROM public.prospect_cadences
   WHERE quote_id = NEW.id AND status IN ('active', 'paused')
   LIMIT 1;
  IF v_existing IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 1. A cadência escolhida, se existir e estiver ativa.
  IF NEW.cadencia_id IS NOT NULL THEN
    SELECT id INTO v_cadence_id
      FROM public.cadences
     WHERE id = NEW.cadencia_id AND is_active;
  END IF;

  -- 2. Sem escolha válida: a cadência padrão de follow-up de orçamento.
  IF v_cadence_id IS NULL THEN
    SELECT id INTO v_cadence_id
      FROM public.cadences
     WHERE cadence_type = 'quote_followup' AND is_active
     ORDER BY created_at ASC
     LIMIT 1;
  END IF;

  IF v_cadence_id IS NOT NULL THEN
    PERFORM public.enroll_quote_in_cadence(NEW.id, v_cadence_id);
  END IF;

  -- 3. Orçamento enviado sem cadência escolhida: o vendedor revisa.
  IF NEW.cadencia_id IS NULL THEN
    SELECT sp.id INTO v_salesperson_id
      FROM public.salespeople sp
     WHERE sp.auth_user_id = NEW.created_by;

    INSERT INTO public.tasks (
      title, description, salesperson_id, priority, status, task_type, due_date, client_id
    ) VALUES (
      'Escolher a cadência de follow-up',
      'O orçamento ' || NEW.id::text || ' foi enviado sem cadência escolhida. '
        || 'A cadência padrão foi aplicada; confira se é a mais adequada.',
      v_salesperson_id,
      'medium',
      'pending',
      'follow_up',
      (now() AT TIME ZONE 'America/Sao_Paulo')::date,
      NEW.client_id
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Users can create requests" ON public.approval_requests;
REVOKE INSERT ON public.approval_requests FROM PUBLIC, anon, authenticated;

ALTER TABLE public.approval_requests
  DROP CONSTRAINT IF EXISTS approval_requests_workflow_id_fkey;
ALTER TABLE public.approval_requests
  ADD CONSTRAINT approval_requests_workflow_id_fkey
  FOREIGN KEY (workflow_id) REFERENCES public.approval_workflows(id) ON DELETE RESTRICT;

COMMIT;
