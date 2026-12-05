-- Transferencia de vendas em massa respeitando a maquina de estados.
--
-- A UI do pipeline precisa mover varias vendas de etapa de uma vez. A RPC
-- public.bulk_update_deal_stages existente faz UPDATE direto em sales.status:
-- como e SECURITY INVOKER e nao valida nada, ela fura duas regras que o
-- caminho individual ja garante hoje:
--   * status_transitions (trigger enforce_status_transition so barra writes via
--     PostgREST; a RPC escreve em sales e o trigger nao valida a semantica);
--   * autorizacao por venda (dono ou admin/manager), replicada em
--     transition_sale_status.
--
-- Esta RPC percorre cada venda chamando public.transition_sale_status, que e o
-- caminho canonico (valida transicao, valida dono e faz o UPDATE). Vendas que o
-- usuario nao pode mover ou cuja transicao e invalida nao derrubam o lote: sao
-- devolvidas em p_falhas para a UI mostrar o que ficou de fora, e as demais
-- sao aplicadas. Transicao para o proprio status atual e ignorada como sucesso.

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
      v_skipped := v_skipped || jsonb_build_object(
        'sale_id', v_id,
        'motivo', SQLERRM
      );
    END;
  END LOOP;

  p_updated := v_updated;
  p_skipped := v_skipped;
END;
$$;

COMMENT ON FUNCTION public.bulk_transition_sale_status(uuid[], text) IS
  'Move varias vendas de etapa pelo caminho canonico (transition_sale_status). '
  'Retorna quantas foram atualizadas e a lista das que ficaram de fora com o motivo.';

GRANT EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text) FROM PUBLIC;