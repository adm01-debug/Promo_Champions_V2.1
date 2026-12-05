CREATE OR REPLACE FUNCTION public.tg_webhook_outbox_from_task()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.enqueue_webhook_event(
      'task.completed', 'tasks', NEW.id,
      jsonb_build_object(
        'task_id', NEW.id,
        'title', NEW.title,
        'task_type', NEW.task_type,
        'priority', NEW.priority,
        'client_id', NEW.client_id,
        'sale_id', NEW.sale_id,
        'salesperson_id', NEW.salesperson_id,
        'completed_at', COALESCE(NEW.completed_at, now())
      )
    );
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'webhook_outbox falhou para a tarefa %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
