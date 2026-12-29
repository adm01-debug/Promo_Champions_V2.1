CREATE OR REPLACE FUNCTION private.follow_up_rotina_diaria(p_agora timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_cfg public.follow_up_settings%ROWTYPE;
  v_abertos constant text[] :=
    ARRAY['lead','prospecting','qualified','proposal','negotiation','pending','open'];
  v_tarefas integer := 0;
  v_alertas integer := 0;
BEGIN
  -- Duas execuções simultâneas criariam tarefa em dobro.
  PERFORM pg_advisory_xact_lock(hashtext('private.follow_up_rotina_diaria'));

  SELECT * INTO v_cfg
    FROM public.follow_up_settings
   ORDER BY updated_at DESC NULLS LAST
   LIMIT 1;

  IF v_cfg.auto_reactivate_class_a IS TRUE AND v_cfg.auto_reactivate_since IS NOT NULL THEN
    WITH automatica AS (
      SELECT t.id, t.sale_id, t.created_at
        FROM public.tasks t
       WHERE t.status = 'pending'
         AND t.deleted_at IS NULL
         AND t.task_type = 'follow_up'
         AND t.description LIKE 'Deal estagnado há %'
    ), alvo AS (
      SELECT s.id, s.client_name, s.product_name, s.salesperson_id,
             floor(extract(epoch FROM p_agora - s.updated_at) / 86400)::int AS dias,
             (SELECT a.id FROM automatica a
               WHERE a.sale_id = s.id
               ORDER BY a.created_at DESC
               LIMIT 1) AS tarefa_parado
        FROM private.sales_reais s
        JOIN public.lead_scores ls ON ls.sale_id = s.id AND ls.score >= 80
        JOIN public.salespeople sp ON sp.id = s.salesperson_id AND sp.is_active
       CROSS JOIN LATERAL (SELECT s.updated_at + interval '360 hours' AS em) congelou
       WHERE s.status = ANY (v_abertos)
         AND s.deleted_at IS NULL
         AND congelou.em <= p_agora
         AND congelou.em >= v_cfg.auto_reactivate_since
         AND NOT EXISTS (
               SELECT 1 FROM public.tasks t
                WHERE t.sale_id = s.id
                  AND ((t.deleted_at IS NULL AND t.status IN ('pending', 'in_progress'))
                       OR coalesce(t.completed_at, t.created_at) >= congelou.em)
                  AND NOT EXISTS (SELECT 1 FROM automatica a WHERE a.id = t.id))
         AND NOT EXISTS (
               SELECT 1 FROM public.follow_up_audit_logs l
                WHERE l.sale_id = s.id
                  AND l.action_type = 'auto_reactivation_task'
                  AND l.created_at >= s.updated_at)
    ), promovidas AS (
      UPDATE public.tasks t
         SET priority = 'high',
             title = 'Reativação Classe A: ' || a.client_name,
             description = 'Lead Classe A congelado há ' || a.dias
               || ' dias sem movimento. ' || t.description
        FROM alvo a
       WHERE t.id = a.tarefa_parado
      RETURNING t.id, t.sale_id
    ), criadas AS (
      INSERT INTO public.tasks
        (title, description, salesperson_id, sale_id, priority, task_type, due_date)
      SELECT 'Reativação Classe A: ' || a.client_name,
             'Lead Classe A congelado há ' || a.dias || ' dias sem movimento. Produto: '
               || a.product_name || '.',
             a.salesperson_id, a.id, 'high', 'follow_up',
             (p_agora AT TIME ZONE 'America/Sao_Paulo')::date
        FROM alvo a
       WHERE a.tarefa_parado IS NULL
      RETURNING id, sale_id
    )
    INSERT INTO public.follow_up_audit_logs (sale_id, action_type, details, status, created_at)
    SELECT r.sale_id, 'auto_reactivation_task',
           jsonb_build_object('task_id', r.id, 'promovida', r.promovida),
           'success', p_agora
      FROM (SELECT id, sale_id, true AS promovida FROM promovidas
             UNION ALL
            SELECT id, sale_id, false FROM criadas) r;
    GET DIAGNOSTICS v_tarefas = ROW_COUNT;
  END IF;

  IF v_cfg.cadence_alerts_enabled IS TRUE AND v_cfg.cadence_alerts_since IS NOT NULL THEN
    WITH marcos AS (
      SELECT DISTINCT d AS dia
        FROM unnest(v_cfg.cadence_days) AS d
       WHERE d > 0
    ), cruzou AS (
      -- Um marco por venda (o maior). A janela de 48h cobre uma execução perdida
      -- sem despejar o atraso acumulado.
      SELECT DISTINCT ON (s.id)
             s.id AS sale_id, s.client_name, sp.auth_user_id AS user_id, m.dia
        FROM private.sales_reais s
        JOIN public.salespeople sp
          ON sp.id = s.salesperson_id AND sp.is_active AND sp.auth_user_id IS NOT NULL
       CROSS JOIN marcos m
       CROSS JOIN LATERAL (SELECT s.updated_at + make_interval(hours => m.dia * 24) AS em) marco
       WHERE s.status = ANY (v_abertos)
         AND s.deleted_at IS NULL
         AND marco.em <= p_agora
         AND marco.em > p_agora - interval '48 hours'
         AND marco.em >= v_cfg.cadence_alerts_since
         AND NOT EXISTS (
               SELECT 1 FROM public.follow_up_audit_logs l
                WHERE l.sale_id = s.id
                  AND l.action_type = 'cadence_alert'
                  AND l.created_at >= s.updated_at
                  AND l.details -> 'dias' >= to_jsonb(m.dia))
       ORDER BY s.id, m.dia DESC
    ), numerado AS (
      SELECT c.*,
             row_number() OVER (PARTITION BY c.user_id ORDER BY c.dia DESC, c.client_name) AS n
        FROM cruzou c
    ), avisos AS (
      INSERT INTO public.notifications
        (user_id, type, category, priority, title, message, action_url, action_label, metadata)
      SELECT user_id, 'follow_up_cadence', 'sales', 'medium',
             CASE WHEN count(*) = 1 THEN '1 negócio sem movimento'
                  ELSE count(*) || ' negócios sem movimento' END,
             string_agg(client_name || ' (D+' || dia || ')', ', ' ORDER BY n)
               FILTER (WHERE n <= 5)
               || CASE WHEN count(*) > 5 THEN ' e mais ' || (count(*) - 5) ELSE '' END,
             '/follow-up', 'Ver follow-up',
             jsonb_build_object('sale_ids', jsonb_agg(sale_id ORDER BY n))
        FROM numerado
       GROUP BY user_id
    )
    INSERT INTO public.follow_up_audit_logs (sale_id, action_type, details, status, created_at)
    SELECT sale_id, 'cadence_alert', jsonb_build_object('dias', dia), 'success', p_agora
      FROM numerado;
    GET DIAGNOSTICS v_alertas = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('tarefas', v_tarefas, 'alertas', v_alertas);
END;
$function$
