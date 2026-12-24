-- Etapa 047 (achado A-136): `decide_commercial_approval` marcava a solicitação
-- como `approved` mesmo quando a escrita que aplica a decisão não afetava
-- nenhuma linha. Reproduzido em produção em 2026-12-24 com BEGIN/ROLLBACK: um
-- pedido do tipo `scoring_rule` apontando para `entity_id` inexistente deixava
-- o status `approved` com o UPDATE em race_scoring_rules acertando 0 linhas.
--
-- Além disso, os casts `(new_values ->> 'amount')::numeric` sem guarda
-- deixavam o erro vazar como exceção crua: a transação abortava (o que é
-- correto — nada era marcado), mas a mensagem não dizia qual campo faltou.
--
-- Correção: cada ramo de aplicação agora exige efeito. Sem efeito, RAISE
-- EXCEPTION e a transação inteira volta — a solicitação continua `pending`
-- e o erro chega legível na tela, que é o que a etapa pede.

BEGIN;

CREATE OR REPLACE FUNCTION public.decide_commercial_approval(
  p_request_id uuid,
  p_status text,
  p_justification text DEFAULT NULL::text
)
RETURNS public.commercial_approval_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_req      public.commercial_approval_requests;
  v_uid      uuid := auth.uid();
  v_actor    uuid;
  v_amount   numeric;
  v_rate     numeric;
  v_afetadas integer;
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
      IF v_amount IS NULL THEN
        RAISE EXCEPTION 'valor_ausente: new_values.amount' USING ERRCODE = 'not_null_violation';
      END IF;
      INSERT INTO public.sales_goals (salesperson_id, month, goal_amount)
      VALUES (v_req.entity_id, v_req.competence_month, v_amount)
      ON CONFLICT (salesperson_id, month)
      DO UPDATE SET goal_amount = EXCLUDED.goal_amount;
      GET DIAGNOSTICS v_afetadas = ROW_COUNT;

    ELSIF v_req.type = 'commission' THEN
      v_rate := (v_req.new_values ->> 'rate')::numeric;
      IF v_rate IS NULL THEN
        RAISE EXCEPTION 'valor_ausente: new_values.rate' USING ERRCODE = 'not_null_violation';
      END IF;
      INSERT INTO public.salesperson_commission_configs (salesperson_id, month, rate)
      VALUES (v_req.entity_id, v_req.competence_month, v_rate)
      ON CONFLICT (salesperson_id, month)
      DO UPDATE SET rate = EXCLUDED.rate, updated_at = now();
      GET DIAGNOSTICS v_afetadas = ROW_COUNT;

    ELSIF v_req.type = 'scoring_rule' THEN
      -- `COALESCE(..., coluna_atual)`: `new_values` pode ser PARCIAL (a tela
      -- manda so o campo alterado). Sem isso, o campo nao enviado vira NULL e
      -- esbarra no NOT NULL de points_per_unit -- ou seja, a RPC derrubava a
      -- transacao e a aprovacao nunca era aplicada.
      UPDATE public.race_scoring_rules
         SET weight          = COALESCE((v_req.new_values ->> 'weight')::numeric, weight),
             points_per_unit = COALESCE((v_req.new_values ->> 'points_per_unit')::numeric,
                                        points_per_unit),
             label           = COALESCE(v_req.new_values ->> 'label', label)
       WHERE id = v_req.entity_id;
      GET DIAGNOSTICS v_afetadas = ROW_COUNT;

      IF v_afetadas = 0 THEN
        RAISE EXCEPTION 'sem_efeito: regra de pontuacao % nao existe',
          v_req.entity_id USING ERRCODE = 'no_data_found';
      END IF;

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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'decide_commercial_approval'
      AND pg_get_functiondef(p.oid) LIKE '%sem_efeito%'
  ) THEN
    RAISE EXCEPTION 'a RPC decide_commercial_approval nao ficou com a guarda de efeito';
  END IF;
END $$;

COMMIT;
