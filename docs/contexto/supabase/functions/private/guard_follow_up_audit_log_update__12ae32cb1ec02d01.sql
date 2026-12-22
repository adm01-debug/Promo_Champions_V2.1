CREATE OR REPLACE FUNCTION private.guard_follow_up_audit_log_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.sale_id IS DISTINCT FROM OLD.sale_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.action_type IS DISTINCT FROM OLD.action_type
     OR NEW.details IS DISTINCT FROM OLD.details
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Log de auditoria de follow-up: só status e retry_count podem ser alterados'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$
