CREATE OR REPLACE FUNCTION private.v4_callback_event_type(p_status text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE p_status
    WHEN 'approved'  THEN 'approved'
    WHEN 'accepted'  THEN 'approved'
    WHEN 'won'       THEN 'approved'
    WHEN 'rejected'  THEN 'rejected'
    WHEN 'expired'   THEN 'expired'
    WHEN 'sent'      THEN 'sent_to_client'
    WHEN 'converted' THEN 'order_created'
    ELSE NULL
  END;
$function$
