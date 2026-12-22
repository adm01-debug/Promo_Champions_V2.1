CREATE OR REPLACE FUNCTION public.claim_email_bulk_drafts_for_retry(p_now timestamp with time zone DEFAULT now(), p_limit integer DEFAULT 50, p_lease interval DEFAULT '00:10:00'::interval)
 RETURNS TABLE(id uuid, job_id uuid, recipient_email text, subject text, body text, error text, retry_count integer, sent_at timestamp with time zone, next_retry_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_limit IS NULL OR p_limit <= 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH reservados AS (
    SELECT d.id
    FROM public.email_bulk_drafts d
    WHERE d.sent_at IS NULL
      AND d.approved = true
      AND d.error IS NOT NULL
      AND (d.next_retry_at IS NULL OR d.next_retry_at <= p_now)
    -- Mesma ordem da function: o erro mais antigo primeiro.
    ORDER BY d.last_error_at ASC NULLS FIRST
    LIMIT p_limit
    FOR UPDATE OF d SKIP LOCKED
  )
  UPDATE public.email_bulk_drafts AS t
     SET next_retry_at = p_now + p_lease,
         updated_at    = now()
    FROM reservados
   WHERE t.id = reservados.id
  RETURNING
    t.id,
    t.job_id,
    t.recipient_email,
    t.subject,
    t.body,
    t.error,
    t.retry_count,
    t.sent_at,
    t.next_retry_at;
END;
$function$
