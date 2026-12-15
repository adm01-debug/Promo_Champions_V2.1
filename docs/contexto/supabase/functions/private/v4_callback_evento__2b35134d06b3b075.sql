CREATE OR REPLACE FUNCTION private.v4_callback_evento(q quotes, p_occurred_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event text := private.v4_callback_event_type(q.status);
BEGIN
  IF v_event IS NULL OR q.external_quote_id IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    -- contrato do Gifts (CallbackSchema)
    'external_quote_id', q.external_quote_id,
    'crm_quote_id',      q.id,
    'event_type',        v_event,
    'status',            q.status,
    'occurred_at',       to_char(p_occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'payload',           jsonb_strip_nulls(jsonb_build_object(
                           'total_value',      q.total_value,
                           'quote_number',     q.quote_number,
                           'rejection_reason', CASE WHEN v_event = 'rejected'
                                                    THEN left(q.rejection_reason, 2000) END
                         )),
    -- chaves do formato antigo, mantidas para a tela admin e os logs
    'quote_id',          q.id,
    'new_status',        q.status,
    'quote_number',      q.quote_number,
    'total',             q.total_value,
    'updated_at',        q.updated_at
  );
END;
$function$
