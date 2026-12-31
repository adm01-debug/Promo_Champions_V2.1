-- Tarefa "Escolher a cadencia de follow-up" so quando ha mais de uma para escolher.
--
-- A decisao do dono (14/12/2026) e: orcamento enviado sem escolha recebe a cadencia padrao e o vendedor
-- ganha uma tarefa para revisar. Em producao so existe uma cadencia de orcamento em uso, entao a tarefa
-- pede uma escolha que nao existe: 174 pendentes de 16 a 31/12/2026, uma por orcamento enviado.
--
-- A partir da segunda cadencia em uso, a tarefa volta sozinha. O resto da funcao e identico ao de
-- 20270314000000. As tarefas ja abertas nao sao mexidas aqui.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.auto_enroll_quote_cadence()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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

  -- 3. Orçamento enviado sem cadência escolhida: o vendedor revisa. Com uma só em uso não há
  --    o que escolher, e a tarefa seria só ruído. Sem nenhuma, a tarefa continua avisando.
  IF NEW.cadencia_id IS NULL
     AND (SELECT count(*) FROM public.cadences WHERE cadence_type = 'quote_followup' AND is_active) <> 1 THEN
    -- quotes.created_by ja e salespeople.id.
    v_salesperson_id := NEW.created_by;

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
$function$;

COMMIT;
