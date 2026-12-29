CREATE OR REPLACE FUNCTION private.orcamento_lembrar_aprovacao(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cfg   jsonb := (SELECT c.value FROM public.app_config c WHERE c.key = 'orcamento.lembrete_aprovacao');
  v_local timestamp := p_agora AT TIME ZONE 'America/Sao_Paulo';
  v_n     integer := 0;
  v_task  uuid;
  q       record;
BEGIN
  UPDATE public.tasks t SET status = 'completed', completed_at = p_agora, updated_at = p_agora
    FROM public.quotes o
   WHERE o.lembrete_aprovacao_task_id = t.id AND t.status IN ('pending', 'in_progress') AND t.deleted_at IS NULL
     AND (o.status <> 'sent' OR o.sent_at > o.lembrete_aprovacao_em OR o.deleted_at IS NOT NULL);

  IF v_cfg->>'desde' IS NULL OR NOT public.eh_dia_util(v_local::date) OR v_local::time NOT BETWEEN '08:00' AND '18:00' THEN
    RETURN 0;
  END IF;

  FOR q IN
    SELECT o.id, o.quote_number, o.title, o.client_name, o.client_id, o.sale_id, o.sent_at, s.id AS vendedor, s.auth_user_id
      FROM public.quotes o JOIN public.salespeople s ON s.id = o.created_by AND s.is_active
     WHERE o.status = 'sent' AND o.deleted_at IS NULL AND NOT o.eh_teste
       AND o.sent_at >= (v_cfg->>'desde')::timestamptz
       AND o.sent_at <= p_agora - make_interval(hours => COALESCE((v_cfg->>'horas')::int, 24))
       AND (o.lembrete_aprovacao_em IS NULL OR o.lembrete_aprovacao_em < o.sent_at)
       AND (o.valid_until IS NULL OR o.valid_until >= v_local::date)
       AND NOT EXISTS (SELECT 1 FROM public.quote_client_approval_evidence e WHERE e.quote_id = o.id AND e.created_at >= o.sent_at)
       AND NOT EXISTS (SELECT 1 FROM public.orcamento_mudanca m WHERE m.quote_id = o.id AND m.resolvida_em IS NULL)
     ORDER BY o.sent_at
       FOR UPDATE OF o SKIP LOCKED
  LOOP
    INSERT INTO public.tasks (title, description, salesperson_id, client_id, sale_id, priority, task_type, due_date)
    VALUES ('Cobrar o e-mail de aprovação do orçamento ' || COALESCE(q.quote_number, q.title),
            q.client_name || ': proposta enviada em ' || to_char(q.sent_at AT TIME ZONE 'America/Sao_Paulo', 'DD/MM "às" HH24:MI')
              || ' e ainda sem resposta. A venda só é lançada com o e-mail de aprovação do cliente.',
            q.vendedor, q.client_id, q.sale_id, 'high', 'follow_up', v_local::date)
    RETURNING id INTO v_task;
    IF q.auth_user_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      VALUES (q.auth_user_id, 'orcamento_sem_aprovacao', 'sales', 'high', 'Orçamento sem o e-mail de aprovação',
              q.client_name || ': cobre a resposta do orçamento ' || COALESCE(q.quote_number, q.title) || '.', '/orcamentos',
              jsonb_build_object('quote_id', q.id, 'task_id', v_task));
    END IF;
    UPDATE public.quotes SET lembrete_aprovacao_em = p_agora, lembrete_aprovacao_task_id = v_task WHERE id = q.id;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$function$
