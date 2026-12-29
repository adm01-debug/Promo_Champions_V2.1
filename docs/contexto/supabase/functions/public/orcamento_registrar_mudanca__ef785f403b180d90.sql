CREATE OR REPLACE FUNCTION public.orcamento_registrar_mudanca(p_quote_id uuid, p_texto text, p_canal text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid   uuid := auth.uid();
  v_quote public.quotes%ROWTYPE;
  -- as pontas sem nenhum espaco em branco (Enter, tabulacao, espaco fixo); o meio fica como o cliente escreveu
  v_texto text := regexp_replace(COALESCE(p_texto, ''), '^[\s\u00a0\u200b\ufeff]+|[\s\u00a0\u200b\ufeff]+$', '', 'g');
  v_id    uuid;
  v_task  uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF length(v_texto) NOT BETWEEN 3 AND 2000 THEN
    RAISE EXCEPTION '[TEXTO_INVALIDO] Escreva o que o cliente pediu (até 2.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF p_canal IS NULL OR p_canal NOT IN ('whatsapp', 'email', 'telefone', 'reuniao') THEN
    RAISE EXCEPTION '[CANAL_INVALIDO] Diga por onde o cliente respondeu.' USING ERRCODE = '22023';
  END IF;

  -- Trava o orcamento: dois cliques seguidos nao abrem duas tarefas.
  SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_quote.created_by IS NOT NULL
                 AND v_quote.created_by IS NOT DISTINCT FROM public.get_current_salesperson_id())) THEN
    -- a mesma resposta para "nao existe" e "nao e seu": nao revela orcamento alheio. PT404 = HTTP 404.
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Orçamento não encontrado ou de outro vendedor' USING ERRCODE = 'PT404';
  END IF;
  IF v_quote.status <> 'sent' THEN
    RAISE EXCEPTION '[NAO_ENVIADO] Só orçamento enviado, à espera do cliente, recebe pedido de mudança.' USING ERRCODE = '22023';
  END IF;

  SELECT m.id INTO v_id FROM public.orcamento_mudanca m
   WHERE m.quote_id = p_quote_id AND m.resolvida_em IS NULL
     AND regexp_replace(m.texto, '\s+', ' ', 'g') = regexp_replace(v_texto, '\s+', ' ', 'g')
   LIMIT 1;
  IF v_id IS NOT NULL THEN
    RETURN jsonb_build_object('mudanca_id', v_id, 'repetido', true, 'sem_vendedor', v_quote.created_by IS NULL);
  END IF;

  IF v_quote.created_by IS NOT NULL THEN
    INSERT INTO public.tasks (title, description, salesperson_id, client_id, sale_id, priority, task_type, due_date)
    VALUES ('Cliente pediu mudança no orçamento ' || COALESCE(v_quote.quote_number, v_quote.title),
            v_quote.client_name || ': ' || v_texto,
            v_quote.created_by, v_quote.client_id, v_quote.sale_id, 'high', 'proposal',
            (now() AT TIME ZONE 'America/Sao_Paulo')::date)
    RETURNING id INTO v_task;
  ELSE
    INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
    SELECT DISTINCT r.user_id, 'orcamento_sem_vendedor', 'sales', 'high',
           'Cliente pediu mudança em orçamento sem vendedor',
           'O orçamento ' || COALESCE(v_quote.quote_number, v_quote.title) || ' (' || v_quote.client_name
             || ') não tem vendedor, e ninguém recebeu a tarefa. Defina quem atende.',
           '/orcamentos', jsonb_build_object('quote_id', v_quote.id)
      FROM public.user_roles r
     WHERE r.role::text IN ('admin', 'manager');
  END IF;

  INSERT INTO public.orcamento_mudanca (quote_id, texto, canal, registrado_por, task_id)
  VALUES (p_quote_id, v_texto, p_canal, v_uid, v_task)
  RETURNING id INTO v_id;

  -- O cliente respondeu: o follow-up automatico deste orcamento para, ate a proposta nova sair.
  UPDATE public.prospect_cadences
     SET status = 'paused', paused_at = now(), paused_reason = 'response_detected:pediu_mudanca', updated_at = now()
   WHERE quote_id = p_quote_id AND status = 'active';

  RETURN jsonb_build_object('mudanca_id', v_id, 'repetido', false, 'sem_vendedor', v_quote.created_by IS NULL);
END;
$function$
