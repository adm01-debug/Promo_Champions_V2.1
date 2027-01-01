-- Desfazer de 20270420000000_motivo_de_perda_em_todo_orcamento_perdido.sql
--
-- Volta os dois gatilhos e a sincronizacao do orcamento com a venda para a versao de 20270355000000
-- (que traz a de 20270339000000). Nenhum motivo gravado e apagado: o desfazer so deixa de cobrar
-- antes de gravar.
--
-- Depois de voltar, o caminho sem usuario logado (Gifts, import, confirmacao de pedido) volta a poder
-- perder orcamento sem motivo. Use so se o dono pedir; o efeito e o problema que a E390 corrigiu.
BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION private.tg_quotes_motivo_de_perda_da_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_rejeitando boolean := NEW.status = 'rejected'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'rejected');
  v_mudou boolean := TG_OP = 'INSERT'
    OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason;
BEGIN
  IF NEW.status = 'expired'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'expired')
     AND NULLIF(btrim(NEW.rejection_reason), '') IS NULL THEN
    NEW.rejection_reason := 'Sem resposta';
  END IF;
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF (v_rejeitando OR (v_mudou AND NULLIF(btrim(NEW.rejection_reason), '') IS NOT NULL))
     AND NOT private.eh_motivo_de_perda(NEW.rejection_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.tg_sales_motivo_de_perda_da_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NULLIF(btrim(NEW.loss_reason), '') IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.loss_reason IS NOT DISTINCT FROM OLD.loss_reason THEN
    RETURN NEW;
  END IF;
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;
  IF NOT private.eh_motivo_de_perda(NEW.loss_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_quote_to_sale_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pipeline_status TEXT;
  v_current_sale_status TEXT;
BEGIN
  IF NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT status INTO v_current_sale_status
  FROM public.sales
  WHERE id = NEW.sale_id;
  IF v_current_sale_status IN ('won', 'completed', 'closed', 'cancelled') THEN
    RETURN NEW;
  END IF;
  v_pipeline_status := CASE
    WHEN NEW.status = 'draft' AND TG_OP = 'UPDATE' AND NEW.reaberto_em IS DISTINCT FROM OLD.reaberto_em THEN v_current_sale_status
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status
  END;
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status
     AND NOT public.is_valid_status_transition('sales', v_current_sale_status, v_pipeline_status) THEN
    RAISE WARNING 'sync_quote_to_sale_status: transicao recusada pela maquina de estados (% -> %), sale %',
      v_current_sale_status, v_pipeline_status, NEW.sale_id;
    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
          THEN NEW.rejection_reason
        ELSE loss_reason
      END,
      updated_at = now()
    WHERE id = NEW.sale_id;
    RETURN NEW;
  END IF;
  UPDATE public.sales
  SET
    status     = v_pipeline_status,
    amount     = NEW.total_value,
    loss_reason = CASE
      WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
        THEN NEW.rejection_reason
      ELSE loss_reason
    END,
    updated_at = now()
  WHERE id = NEW.sale_id;
  RETURN NEW;
END;
$function$;

-- Recria a transicao individual e o lote como eram em 20261002020100 e 20261211150000.
DROP FUNCTION IF EXISTS public.transition_sale_status(uuid, text, uuid);

CREATE OR REPLACE FUNCTION public.transition_sale_status(
  p_sale_id           uuid,
  p_new_status        text,
  p_pipeline_id       uuid    DEFAULT NULL,
  p_expected_version  integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_current text;
  v_version integer;
  v_owner   uuid;
  v_closer  uuid;
  v_caller  uuid;
BEGIN
  SELECT status, version, salesperson_id, closer_id INTO v_current, v_version, v_owner, v_closer
    FROM public.sales
    WHERE id = p_sale_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada: %', p_sale_id;
  END IF;

  -- SECURITY DEFINER ignora RLS: replica a regra das policies de UPDATE em
  -- sales (dono da venda, closer atribuído ou admin/manager). Chamadas via
  -- service_role ou pg_cron (auth.uid() IS NULL) seguem autorizadas.
  -- O chamador precisa ter salespeople.id próprio: sem ele, IS DISTINCT FROM
  -- com NULLs dos dois lados passaria sem checar nada (NULL não é distinto de
  -- NULL), autorizando qualquer usuário logado sem vínculo com a venda.
  v_caller := public.get_current_salesperson_id();
  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_or_manager(auth.uid())
     AND (v_caller IS NULL
          OR (v_owner IS DISTINCT FROM v_caller
              AND v_closer IS DISTINCT FROM v_caller)) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_expected_version IS NOT NULL
     AND v_version IS DISTINCT FROM p_expected_version THEN
    RAISE EXCEPTION 'optimistic_lock_conflict: versão esperada %, versão atual %',
      p_expected_version, v_version;
  END IF;

  IF v_current IS DISTINCT FROM p_new_status
     AND NOT public.is_valid_status_transition('sales', v_current, p_new_status) THEN
    RAISE EXCEPTION 'Transição de status inválida em sales: % → %',
      v_current, p_new_status
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.sales
    SET status      = p_new_status,
        pipeline_id = COALESCE(p_pipeline_id, pipeline_id),
        updated_at  = now()
    WHERE id = p_sale_id;
END;
$$;

COMMENT ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer) IS
  'Transição de status via máquina de estados; p_expected_version aplica optimistic locking (conflito → optimistic_lock_conflict). Autoriza dono, closer ou admin/manager.';

REVOKE ALL ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer) TO authenticated, service_role;

-- Igual a de 20261211150000: lote sem motivo opcional (volta a nao repassar p_loss_reason).
DROP FUNCTION IF EXISTS public.bulk_transition_sale_status(uuid[], text);
CREATE OR REPLACE FUNCTION public.bulk_transition_sale_status(
  p_sale_ids uuid[],
  p_new_status text,
  OUT p_updated integer,
  OUT p_skipped jsonb
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_skipped jsonb := '[]'::jsonb;
  v_updated integer := 0;
BEGIN
  IF p_sale_ids IS NULL OR cardinality(p_sale_ids) = 0 THEN
    RETURN;
  END IF;
  IF p_new_status IS NULL OR btrim(p_new_status) = '' THEN
    RAISE EXCEPTION 'p_new_status obrigatorio' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  FOREACH v_id IN ARRAY p_sale_ids LOOP
    BEGIN
      PERFORM public.transition_sale_status(v_id, p_new_status, NULL);
      v_updated := v_updated + 1;
    EXCEPTION WHEN OTHERS THEN
      v_skipped := v_skipped || jsonb_build_object('sale_id', v_id, 'motivo', SQLERRM);
    END;
  END LOOP;
  p_updated := v_updated;
  p_skipped := v_skipped;
END;
$$;
GRANT EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text) FROM PUBLIC;
DROP TRIGGER IF EXISTS trg_sales_motivo_de_perda_da_lista_e390 ON public.sales;
DROP TRIGGER IF EXISTS trg_sales_motivo_de_perda_da_lista_e390_status ON public.sales;
DROP TRIGGER IF EXISTS trg_quotes_motivo_de_perda_da_lista_e390 ON public.quotes;
DROP FUNCTION IF EXISTS private.tg_sales_motivo_de_perda_da_lista_e390();
DROP FUNCTION IF EXISTS private.tg_quotes_motivo_de_perda_da_lista_e390();
-- Os gatilhos originais (trg_sales_motivo_de_perda_da_lista e trg_quotes_motivo_de_perda_da_lista)
-- nunca foram apagados; as funcoes deles voltaram acima.
DROP FUNCTION IF EXISTS private.e390_perda_com_motivo(uuid);

COMMIT;