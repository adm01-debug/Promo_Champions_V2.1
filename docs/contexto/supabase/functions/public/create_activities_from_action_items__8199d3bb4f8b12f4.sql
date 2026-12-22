CREATE OR REPLACE FUNCTION public.create_activities_from_action_items(_recording_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec RECORD;
  v_caller_sp uuid;
  v_item jsonb;
  v_inserted int := 0;
  v_tag text;
  v_title text;
  v_priority task_priority;
BEGIN
  SELECT id, salesperson_id, sale_id, action_items, title
    INTO v_rec
  FROM public.call_recordings
  WHERE id = _recording_id;

  IF v_rec.id IS NULL THEN
    RAISE EXCEPTION 'Recording not found';
  END IF;

  v_caller_sp := public.get_current_salesperson_id();
  IF v_rec.salesperson_id <> v_caller_sp AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  v_tag := '[ai-summary:' || _recording_id::text || ']';

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(v_rec.action_items, '[]'::jsonb))
  LOOP
    v_title := COALESCE(NULLIF(btrim(v_item->>'title'), ''), 'Follow-up da reunião');

    -- priority chega em PT-BR da edge function summarize-call-recording
    -- (enum alta/média/baixa, supabase/functions/summarize-call-recording/index.ts).
    v_priority := CASE lower(COALESCE(v_item->>'priority', ''))
      WHEN 'alta'  THEN 'high'::task_priority
      WHEN 'média' THEN 'medium'::task_priority
      WHEN 'media' THEN 'medium'::task_priority
      WHEN 'baixa' THEN 'low'::task_priority
      ELSE 'medium'::task_priority
    END;

    -- Idempotência de legado: preservada como estava, caso alguma atividade
    -- viva já carregue a tag desta gravação (o INSERT antigo estourava 22P02,
    -- então na prática não há linha assim; a checagem continua aqui para não
    -- duplicar o item e para manter o contrato de soft delete em activities).
    IF EXISTS (
      SELECT 1 FROM public.activities
      WHERE deleted_at IS NULL
        AND salesperson_id = v_rec.salesperson_id
        AND notes LIKE '%' || v_tag || '%'
        AND notes LIKE '%' || v_title || '%'
    ) THEN
      CONTINUE;
    END IF;

    -- Idempotência no destino novo: mesma gravação + mesmo título já virou
    -- tarefa viva. source_insight_id não serve de chave (FK aponta para
    -- win_loss_insights), então a tag fica na description.
    IF EXISTS (
      SELECT 1 FROM public.tasks
      WHERE deleted_at IS NULL
        AND salesperson_id = v_rec.salesperson_id
        AND description LIKE '%' || v_tag || '%'
        AND title = v_title
    ) THEN
      CONTINUE;
    END IF;

    -- due_date omitida de propósito: cai no default CURRENT_DATE. due_hint é
    -- texto livre ("próxima semana") e parsear data daí erraria calado, então
    -- o prazo sugerido pela IA vai na description.
    INSERT INTO public.tasks (
      title, description, task_type, status, priority, sale_id, salesperson_id
    ) VALUES (
      v_title,
      v_tag ||
        COALESCE(' | Prazo: ' || (v_item->>'due_hint'), '') ||
        COALESCE(' | Responsável: ' || (v_item->>'owner_hint'), ''),
      'follow_up'::task_type,
      'pending'::task_status,
      v_priority,
      v_rec.sale_id,
      v_rec.salesperson_id
    );
    v_inserted := v_inserted + 1;
  END LOOP;

  RETURN v_inserted;
END;
$function$
