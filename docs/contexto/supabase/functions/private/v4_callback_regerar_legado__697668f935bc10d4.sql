CREATE OR REPLACE FUNCTION private.v4_callback_regerar_legado(p_aplicar boolean DEFAULT false)
 RETURNS TABLE(dead_letter_id uuid, external_quote_id text, status_legado text, status_atual text, acao text, novo_id uuid)
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  r       record;
  v_q     public.quotes;
  v_corpo jsonb;
  v_novo  uuid;
  v_agora timestamptz;
BEGIN
  -- trava as legadas antes de ler (FOR UPDATE nao combina com window function)
  PERFORM 1
    FROM public.v4_callback_dead_letters d
   WHERE d.event_type = 'quote_status_changed'
     AND d.resolved_at IS NULL
     FOR UPDATE;

  FOR r IN
    SELECT d.id, d.external_quote_id, d.quote_id, d.created_at,
           d.payload->>'new_status' AS status_legado,
           d.payload->>'updated_at' AS updated_at_legado,
           row_number() OVER (PARTITION BY d.external_quote_id
                              ORDER BY d.created_at DESC, d.id DESC) AS ordem
    FROM public.v4_callback_dead_letters d
    WHERE d.event_type = 'quote_status_changed'
      AND d.resolved_at IS NULL
    ORDER BY d.external_quote_id, d.created_at
  LOOP
    dead_letter_id    := r.id;
    external_quote_id := r.external_quote_id;
    status_legado     := r.status_legado;
    status_atual      := NULL;
    novo_id           := NULL;

    SELECT * INTO v_q FROM public.quotes q WHERE q.id = r.quote_id;
    IF FOUND THEN
      status_atual := v_q.status;
    END IF;

    IF r.ordem > 1 OR EXISTS (
         SELECT 1 FROM public.v4_callback_dead_letters n
         WHERE n.external_quote_id = r.external_quote_id
           AND n.event_type <> 'quote_status_changed'
           AND n.created_at > r.created_at
       ) THEN
      acao := 'superado';
      IF p_aplicar THEN
        UPDATE public.v4_callback_dead_letters
           SET resolved_at = now(),
               last_error  = 'legado_superado: evento mais novo do mesmo orcamento'
         WHERE id = r.id;
      END IF;
    ELSIF v_q.id IS NULL THEN
      acao := 'ignorado_orcamento_sumiu';
    ELSIF v_q.status IS DISTINCT FROM r.status_legado THEN
      acao := 'ignorado_status_mudou';
    ELSIF private.v4_callback_event_type(v_q.status) IS NULL THEN
      acao := 'ignorado_sem_evento';
    ELSE
      acao := 'regerar';
      IF p_aplicar THEN
        v_agora := clock_timestamp();
        v_corpo := private.v4_callback_evento(v_q, v_agora);
        v_corpo := jsonb_set(
          v_corpo, '{payload}',
          (v_corpo->'payload') || jsonb_strip_nulls(jsonb_build_object(
            'occurred_at_original', r.updated_at_legado,
            'reprocessado_de',      r.id
          ))
        );
        INSERT INTO public.v4_callback_dead_letters (
          external_quote_id, quote_id, event_type, payload, next_retry_at, created_at
        )
        VALUES (
          v_q.external_quote_id, v_q.id, v_corpo->>'event_type', v_corpo, v_agora, v_agora
        )
        RETURNING id INTO v_novo;

        UPDATE public.v4_callback_dead_letters
           SET resolved_at = now(),
               last_error  = 'legado_regerado: ' || v_novo::text
         WHERE id = r.id;
        novo_id := v_novo;
      END IF;
    END IF;

    RETURN NEXT;
  END LOOP;
END;
$function$
