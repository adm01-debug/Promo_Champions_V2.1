-- [Etapa 047 — 04-PLANO.md] So marcar "aprovado" depois de a mudanca ser aplicada.
--
-- PROBLEMA (Achado A-136)
-- A tela de aprovacao comercial (src/pages/admin/AdminComercial.tsx:228-311) fazia
-- duas escritas sem transacao, e na ordem errada:
--   1. aplicava a mudanca (upsert em sales_goals / salesperson_commission_configs ou
--      update em race_scoring_rules) SEM checar o resultado — `await` sem `error`,
--      o erro era engolido;
--   2. so depois marcava a solicitacao como 'approved'.
-- Se a RLS, uma constraint ou a rede bloqueassem a etapa 1, a solicitacao ficava
-- registrada como aprovada e a mudanca nao acontecia: meta/regra/taxa "aprovada"
-- pelo painel e ausente no banco.
--
-- CORRECAO
-- Uma RPC transacional `decide_commercial_approval(p_request_id, p_status,
-- p_justification)` no molde de `fn_convert_quote_to_sale`: aplica a mudanca E marca
-- a solicitacao na mesma transacao; se a aplicacao falhar, nada e marcado e o erro
-- chega a tela.
--
-- Decisoes registradas:
--  * `approver_id` vem de `auth.uid()`, nunca de parametro (mesmo padrao de
--    `transition_commission_status`, 20261210090000).
--  * Guarda de papel por is_admin_or_manager() sem argumento (a sobrecarga com
--    parametro aceita qualquer autenticado, nao serve de guarda). Aprovar exige
--    admin/manager; recusar o proprio pedido e permitido ao solicitante.
--  * Solicitacao que nao esta 'pending' nao pode ser decidida de novo (idempotencia
--    explicita, evita aprovacao em cima de aprovacao).
--  * `updated_at`, `approved_at` e `effective_at` sobem com a decisao.
--  * A RPC e SECURITY DEFINER (as tabelas alvo tem policy so de admin), valida a
--    role dentro do corpo e fixa `search_path`.
--
-- Nenhuma linha existente e alterada por esta migration.

CREATE OR REPLACE FUNCTION public.decide_commercial_approval(
  p_request_id    uuid,
  p_status        text,
  p_justification text DEFAULT NULL
)
RETURNS public.commercial_approval_requests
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

COMMENT ON FUNCTION public.decide_commercial_approval(uuid, text, text) IS
  'Etapa 047: aplica a mudanca da solicitacao e marca a decisao na mesma transacao; falha aplicando = nada marcado.';

REVOKE ALL ON FUNCTION public.decide_commercial_approval(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_commercial_approval(uuid, text, text) TO authenticated, service_role;

-- ── Verificacao (rodar no banco de destino depois de aplicar) ───────────────
--   -- com uma solicitacao 'goal' pendente, como admin, forcando falha (amount nulo):
--   SELECT public.decide_commercial_approval('<id>', 'approved', 'teste');
--   -- esperado: erro, e a solicitacao continua status = 'pending'
--   -- com valor valido: status vira 'approved' E sales_goals tem a meta nova