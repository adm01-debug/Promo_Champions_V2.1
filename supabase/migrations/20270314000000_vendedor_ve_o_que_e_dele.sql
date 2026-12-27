-- O vendedor passa a ver o que e dele: o banco comparava/gravava salespeople.id
-- onde o certo era o id de login (auth.users.id), ou o contrario.
--
--   1. Follow-up de orcamento nascia sem vendedor (enroll_quote_in_cadence e
--      auto_enroll_quote_cadence procuravam salespeople.auth_user_id =
--      quotes.created_by, que ja e salespeople.id). Inclui backfill.
--   2. whatsapp_conversations: as policies exigiam sales.salesperson_id =
--      auth.uid(), entao o historico nunca era gravado nem lido.
--   3. client_churn_alerts_state: mesma troca na policy de leitura.
--   4. Avisos de material: notifications.user_id recebia salespeople.id; o
--      boost de influencia ainda derrubava o registro de uso de quem nao e
--      gestor (RLS de notifications). Como o boost passa a avisar de fato, so
--      conta negocio que existe em sales e avisa uma vez por material e marco.
--   5. process_lead_intent_event: falhava ao inserir em cadence_tasks sem
--      cadence_step_id e notificava o id errado. Tambem nao conferia o dono:
--      agora so o vendedor da cadencia ou a gestao (a rotina de e-mail, sem
--      usuario logado, segue passando).
--
-- Idempotente: CREATE OR REPLACE, DROP POLICY IF EXISTS e backfill so onde o
-- vendedor esta vazio.

-- 1. Follow-up de orcamento ------------------------------------------------
CREATE OR REPLACE FUNCTION public.enroll_quote_in_cadence(_quote_id uuid, _cadence_id uuid, _prioridade text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_enrollment_id uuid;
  v_salesperson_id uuid;
  v_prioridade text;
  v_prioridade_orcamento text;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  SELECT q.prioridade INTO v_prioridade_orcamento
  FROM public.quotes q
  WHERE q.id = _quote_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: orçamento % não existe', _quote_id
      USING ERRCODE = 'P0002';
  END IF;

  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_or_manager(auth.uid())
     AND NOT EXISTS (
       SELECT 1 FROM public.quotes q
       WHERE q.id = _quote_id
         AND q.created_by IS NOT NULL
         AND q.created_by = public.get_current_salesperson_id()
     ) THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: sem permissão para este orçamento'
      USING ERRCODE = '42501';
  END IF;

  v_prioridade := lower(COALESCE(NULLIF(btrim(_prioridade), ''), v_prioridade_orcamento, 'media'));
  IF v_prioridade NOT IN ('alta', 'media', 'baixa') THEN
    RAISE EXCEPTION 'enroll_quote_in_cadence: prioridade inválida (%)', _prioridade
      USING ERRCODE = '22023';
  END IF;

  -- quotes.created_by ja e salespeople.id (FK quotes_created_by_fkey).
  SELECT q.created_by INTO v_salesperson_id
  FROM public.quotes q
  WHERE q.id = _quote_id;

  INSERT INTO public.prospect_cadences (
    quote_id, cadence_id, salesperson_id, enrollment_source, next_action_date, prioridade
  ) VALUES (
    _quote_id, _cadence_id, v_salesperson_id, 'manual', v_hoje, v_prioridade
  )
  RETURNING id INTO v_enrollment_id;

  -- Data provisoria de hoje (a tela mostra algo) e scheduled_at NULL: o motor
  -- calcula o instante real em horas/dias uteis antes do primeiro toque.
  INSERT INTO public.cadence_tasks (prospect_cadence_id, cadence_step_id, scheduled_date, scheduled_at)
  SELECT v_enrollment_id,
         cs.id,
         v_hoje,
         NULL
  FROM public.cadence_steps cs
  WHERE cs.cadence_id = _cadence_id
    AND cs.arquivado_em IS NULL
    AND (cs.prioridades IS NULL OR v_prioridade = ANY (cs.prioridades))
  ORDER BY cs.step_order;

  RETURN v_enrollment_id;
END;
$function$;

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

  -- 3. Orçamento enviado sem cadência escolhida: o vendedor revisa.
  IF NEW.cadencia_id IS NULL THEN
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

-- Backfill: cadencias de orcamento e tarefas de revisao que nasceram sem dono.
UPDATE public.prospect_cadences pc
   SET salesperson_id = q.created_by
  FROM public.quotes q
 WHERE q.id = pc.quote_id
   AND pc.salesperson_id IS NULL
   AND q.created_by IS NOT NULL;

UPDATE public.tasks t
   SET salesperson_id = q.created_by
  FROM public.quotes q
 WHERE t.salesperson_id IS NULL
   AND t.title = 'Escolher a cadência de follow-up'
   AND t.description LIKE 'O orçamento ' || q.id::text || ' foi enviado%'
   AND q.created_by IS NOT NULL;

-- 2. Historico de WhatsApp da venda ----------------------------------------
DROP POLICY IF EXISTS "Users can log WhatsApp messages" ON public.whatsapp_conversations;
CREATE POLICY "Users can log WhatsApp messages" ON public.whatsapp_conversations
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.sales s
     WHERE s.id = whatsapp_conversations.sale_id
       AND (s.salesperson_id = public.get_current_salesperson_id()
            OR public.is_admin_or_manager(auth.uid()))
  ));

DROP POLICY IF EXISTS "Users can view WhatsApp conversations for their sales" ON public.whatsapp_conversations;
CREATE POLICY "Users can view WhatsApp conversations for their sales" ON public.whatsapp_conversations
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.sales s
     WHERE s.id = whatsapp_conversations.sale_id
       AND (s.salesperson_id = public.get_current_salesperson_id()
            OR public.is_admin_or_manager(auth.uid()))
  ));

-- 3. Card de risco de churn -------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own churn alert state" ON public.client_churn_alerts_state;
CREATE POLICY "Users can view their own churn alert state" ON public.client_churn_alerts_state
  FOR SELECT TO authenticated
  USING (salesperson_id = public.get_current_salesperson_id()
         OR public.is_admin_or_manager(auth.uid()));

-- 4. Avisos de material de vendas ------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_asset_ai_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Se view_count atingir um limite (ex: 50) e for ativo, notifica como 'IA Ativa'
    IF NEW.view_count >= 50 AND OLD.view_count < 50 THEN
        INSERT INTO public.notifications (
            user_id,
            type,
            title,
            message,
            category,
            priority,
            action_url
        )
        SELECT 
            sp.auth_user_id,
            'info',
            '🚀 Novo Material IA Ativa: ' || NEW.title,
            'Este material atingiu o nível de Elite e agora possui suporte neural aprimorado.',
            'ai',
            'high',
            '/sales-enablement'
        FROM public.salespeople sp
        WHERE sp.auth_user_id IS NOT NULL;
    END IF;
    RETURN NEW;
END;
$function$;

-- SECURITY DEFINER: o aviso vai para outros usuarios, e o gatilho roda no
-- INSERT feito pelo proprio vendedor em asset_usage_logs.
CREATE OR REPLACE FUNCTION public.notify_asset_influence_boost()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_deals_count BIGINT;
    v_asset_title TEXT;
BEGIN
    -- So avisa quando o registro traz um negocio ainda nao contado para o material.
    -- deal_id nao tem chave estrangeira: negocio que nao existe em sales nao vale.
    IF NEW.deal_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM public.sales s WHERE s.id = NEW.deal_id)
       OR EXISTS (
        SELECT 1 FROM asset_usage_logs
         WHERE asset_id = NEW.asset_id AND deal_id = NEW.deal_id AND id <> NEW.id
    ) THEN
        RETURN NEW;
    END IF;

    -- Um registro por vez por material: dois simultaneos nao duplicam o aviso.
    PERFORM pg_advisory_xact_lock(hashtextextended('asset_influence_boost:' || NEW.asset_id::text, 0));

    -- Verifica quantos deals esse asset influenciou
    SELECT COUNT(DISTINCT l.deal_id) INTO v_deals_count
    FROM asset_usage_logs l
    JOIN public.sales s ON s.id = l.deal_id
    WHERE l.asset_id = NEW.asset_id;

    -- Notifica a cada 10 deals influenciados
    IF v_deals_count > 0 AND v_deals_count % 10 = 0 THEN
        SELECT title INTO v_asset_title FROM sales_enablement_assets WHERE id = NEW.asset_id;
        
        INSERT INTO public.notifications (
            user_id,
            type,
            title,
            message,
            category,
            priority,
            action_url,
            metadata
        )
        SELECT 
            sp.auth_user_id,
            'sales_milestone',
            '🔥 Boost de Eficiência: ' || v_asset_title,
            'Este material já foi usado em ' || v_deals_count || ' negócios. Considere usá-lo mais vezes.',
            'sales',
            'medium',
            '/sales-enablement',
            jsonb_build_object('boost_asset_id', NEW.asset_id, 'boost_marco', v_deals_count)
        FROM salespeople sp
        WHERE sp.auth_user_id IS NOT NULL
          -- AFTER ... FOR EACH ROW: num insert em lote toda linha ve o total final.
          AND NOT EXISTS (
            SELECT 1 FROM public.notifications n
             WHERE n.user_id = sp.auth_user_id
               AND n.metadata @> jsonb_build_object('boost_asset_id', NEW.asset_id, 'boost_marco', v_deals_count)
          );
    END IF;
    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.notify_asset_influence_boost() FROM PUBLIC, anon;

-- 5. Alerta de lead quente --------------------------------------------------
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
$function$;

-- Sem login, auth.uid() e NULL e passaria pela checagem acima: anon nao executa.
REVOKE ALL ON FUNCTION public.process_lead_intent_event(uuid, text, jsonb) FROM PUBLIC, anon;
