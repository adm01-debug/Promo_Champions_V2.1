CREATE OR REPLACE FUNCTION public.process_lead_intent_event(p_prospect_cadence_id uuid, p_event_type text, p_details jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_prospect RECORD;
    v_rule RECORD;
    v_event_count INTEGER;
    v_transitioned BOOLEAN := FALSE;
    v_result JSONB;
    v_user_id uuid;
BEGIN
    -- Get prospect info
    SELECT pc.*, c.name as cadence_name, pc.salesperson_id
    INTO v_prospect
    FROM prospect_cadences pc
    JOIN cadences c ON c.id = pc.cadence_id
    WHERE pc.id = p_prospect_cadence_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('error', 'Prospect not found');
    END IF;

    -- SECURITY DEFINER ignora a RLS: repete aqui a regra de escrita de
    -- prospect_cadences. COALESCE porque cadencia sem vendedor daria NULL.
    -- auth.uid() NULL e a rotina de e-mail (service_role).
    IF auth.uid() IS NOT NULL
       AND NOT public.is_admin_or_manager(auth.uid())
       AND NOT COALESCE(v_prospect.salesperson_id = public.get_current_salesperson_id(), false) THEN
        RAISE EXCEPTION 'process_lead_intent_event: sem permissão para esta cadência'
          USING ERRCODE = '42501';
    END IF;

    -- Log the event
    INSERT INTO intent_audit_logs (lead_id, event_type, details)
    VALUES (p_prospect_cadence_id, p_event_type, p_details);

    -- Check for matching rules for the current stage
    FOR v_rule IN 
        SELECT * FROM cadence_funnel_rules 
        WHERE is_active = true 
          AND from_stage = v_prospect.funnel_stage 
          AND condition_type = p_event_type
    LOOP
        -- Count occurrences within time window
        SELECT count(*)
        INTO v_event_count
        FROM intent_audit_logs
        WHERE lead_id = p_prospect_cadence_id
          AND event_type = p_event_type
          AND created_at >= now() - (v_rule.time_window_hours || ' hours')::interval;

        -- Check if condition is met
        IF v_event_count >= v_rule.condition_value THEN
            -- Update prospect stage
            UPDATE prospect_cadences
            SET funnel_stage = v_rule.to_stage,
                updated_at = now()
            WHERE id = p_prospect_cadence_id;

            v_transitioned := TRUE;

            -- If transitioned to "high_interest", create a "Ligar Agora" task
            IF v_rule.to_stage = 'high_interest' THEN
                -- cadence_tasks exige cadence_step_id (passo da cadencia) e este
                -- aviso nao tem passo: vira uma tarefa comum do vendedor.
                INSERT INTO tasks (
                    title,
                    description,
                    salesperson_id,
                    sale_id,
                    client_id,
                    priority,
                    task_type,
                    due_date
                ) VALUES (
                    'Ligar agora: lead com alto interesse',
                    'Gatilho de Intenção: ' || p_event_type || ' (' || v_event_count || ' vezes)',
                    v_prospect.salesperson_id,
                    v_prospect.sale_id,
                    (SELECT q.client_id FROM quotes q WHERE q.id = v_prospect.quote_id),
                    'high',
                    'call',
                    (now() AT TIME ZONE 'America/Sao_Paulo')::date
                );

                -- Notify salesperson
                -- notifications.user_id e o id de login, nao o id do vendedor.
                SELECT sp.auth_user_id INTO v_user_id
                  FROM salespeople sp
                 WHERE sp.id = v_prospect.salesperson_id;

                IF v_user_id IS NOT NULL THEN
                    INSERT INTO notifications (
                        user_id,
                        type,
                        category,
                        priority,
                        title,
                        message,
                        icon,
                        metadata
                    ) VALUES (
                        v_user_id,
                        'alert',
                        'sales',
                        'high',
                        '🔥 Lead com Alto Interesse!',
                        'O lead ' || substring(p_prospect_cadence_id::text, 1, 8) || ' realizou ' || v_event_count || ' ' || p_event_type || '(s). Ligue agora!',
                        'Flame',
                        jsonb_build_object('prospect_id', p_prospect_cadence_id, 'event_type', p_event_type)
                    );
                END IF;
            END IF;

            -- Exit loop after first successful transition
            EXIT;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'transitioned', v_transitioned,
        'new_stage', CASE WHEN v_transitioned THEN v_rule.to_stage ELSE v_prospect.funnel_stage END,
        'event_count', v_event_count
    );
END;
$function$
