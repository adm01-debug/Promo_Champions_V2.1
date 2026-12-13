-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219690000'
-- name='20261219690000_aprovacao_comercial_atomica', com `statements` NULL
-- (texto original da migration não ficou gravado). Este arquivo documenta o
-- estado atual via introspecção do catálogo (pg_get_functiondef, medido em
-- 2026-12-13), não foi possível recuperar o DDL textual original.
--
-- OBJETO IDENTIFICADO: public.decide_commercial_approval(p_request_id,
-- p_status, p_justification). Decide (aprova/rejeita) uma solicitação em
-- public.commercial_approval_requests dentro de uma única função PL/pgSQL —
-- trava a linha com `SELECT ... FOR UPDATE` antes de checar autorização e
-- estado atual, aplica o efeito (grava em sales_goals /
-- salesperson_commission_configs / race_scoring_rules conforme o tipo),
-- grava audit_logs e só então atualiza o status da solicitação — tudo como
-- uma transação atômica implícita da função (SECURITY DEFINER), daí
-- "aprovação comercial atômica".
CREATE OR REPLACE FUNCTION public.decide_commercial_approval(p_request_id uuid, p_status text, p_justification text DEFAULT NULL::text)
 RETURNS commercial_approval_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_req    public.commercial_approval_requests;
  v_uid    uuid := auth.uid();
  v_actor  uuid;
  v_amount numeric;
  v_rate   numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF p_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'status_invalido: %', p_status USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_req
    FROM public.commercial_approval_requests
   WHERE id = p_request_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'solicitacao_nao_encontrada: %', p_request_id USING ERRCODE = 'no_data_found';
  END IF;

  IF NOT public.is_admin_or_manager() AND v_req.requester_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NOT public.is_admin_or_manager() AND p_status = 'approved' THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_req.status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'solicitacao_ja_decidida: %', v_req.status USING ERRCODE = 'check_violation';
  END IF;

  IF p_status = 'approved' THEN
    IF v_req.type = 'goal' THEN
      v_amount := (v_req.new_values ->> 'amount')::numeric;
      INSERT INTO public.sales_goals (salesperson_id, month, goal_amount)
      VALUES (v_req.entity_id, v_req.competence_month, v_amount)
      ON CONFLICT (salesperson_id, month)
      DO UPDATE SET goal_amount = EXCLUDED.goal_amount;

    ELSIF v_req.type = 'commission' THEN
      v_rate := (v_req.new_values ->> 'rate')::numeric;
      INSERT INTO public.salesperson_commission_configs (salesperson_id, month, rate)
      VALUES (v_req.entity_id, v_req.competence_month, v_rate)
      ON CONFLICT (salesperson_id, month)
      DO UPDATE SET rate = EXCLUDED.rate, updated_at = now();

    ELSIF v_req.type = 'scoring_rule' THEN
      UPDATE public.race_scoring_rules
         SET weight          = (v_req.new_values ->> 'weight')::numeric,
             points_per_unit = (v_req.new_values ->> 'points_per_unit')::numeric,
             label           = v_req.new_values ->> 'label'
       WHERE id = v_req.entity_id;

    ELSE
      RAISE EXCEPTION 'tipo_desconhecido: %', v_req.type USING ERRCODE = 'check_violation';
    END IF;

    v_actor := v_uid;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes, metadata)
    VALUES (
      v_actor,
      'approved_' || v_req.type,
      v_req.type,
      v_req.entity_id::text,
      jsonb_build_object('from', v_req.old_values, 'to', v_req.new_values),
      jsonb_build_object('approval_request_id', v_req.id, 'justification', p_justification)
    );
  ELSE
    v_actor := v_uid;
  END IF;

  UPDATE public.commercial_approval_requests
     SET status        = p_status,
         approver_id   = v_actor,
         justification = COALESCE(p_justification, justification),
         updated_at    = now(),
         approved_at   = CASE WHEN p_status = 'approved' THEN now() ELSE approved_at END,
         effective_at  = CASE WHEN p_status = 'approved' THEN
                           COALESCE(effective_at, v_req.competence_month::timestamptz)
                         ELSE effective_at END
   WHERE id = p_request_id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$function$;

-- Grants mínimos (confirmados via has_function_privilege): authenticated e
-- service_role executam; anon não.
GRANT EXECUTE ON FUNCTION public.decide_commercial_approval(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decide_commercial_approval(uuid, text, text) TO service_role;
