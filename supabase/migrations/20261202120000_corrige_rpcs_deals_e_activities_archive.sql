-- Corrige duas RPCs de 20260104181001_stored_procedures_additional.sql que
-- referenciam relacoes inexistentes neste banco:
--   * bulk_update_deal_stages fazia UPDATE em public.deals (nao existe: o CRM
--     guarda a venda/lead em public.sales, com o estagio em sales.status);
--   * archive_old_activities movia linhas para public.activities_archive
--     (tambem inexistente) e fazia DELETE fisico — activities ja tem
--     soft-delete (deleted_at/deleted_by/delete_reason), entao arquivar passa
--     a marcar, preservando o historico.
-- Ambas estavam quebradas em producao: qualquer chamada abortava com
-- "relation does not exist".

CREATE OR REPLACE FUNCTION public.bulk_update_deal_stages(
  p_deal_ids UUID[],
  p_new_stage TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_updated_count INTEGER;
BEGIN
  IF p_deal_ids IS NULL OR cardinality(p_deal_ids) = 0 THEN
    RETURN 0;
  END IF;

  UPDATE public.sales
     SET status = p_new_stage,
         updated_at = NOW()
   WHERE id = ANY (p_deal_ids)
     AND deleted_at IS NULL;

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  RETURN v_updated_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.archive_old_activities(
  p_days_old INTEGER DEFAULT 365
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_archived_count INTEGER;
BEGIN
  UPDATE public.activities
     SET deleted_at = NOW(),
         delete_reason = COALESCE(delete_reason, 'archived_automaticamente')
   WHERE deleted_at IS NULL
     AND created_at < NOW() - make_interval(days => GREATEST(p_days_old, 1));

  GET DIAGNOSTICS v_archived_count = ROW_COUNT;
  RETURN v_archived_count;
END;
$$;

COMMENT ON FUNCTION public.bulk_update_deal_stages(UUID[], TEXT) IS
  'Atualiza o estagio (sales.status) de varias vendas. deals nao existe neste banco.';
COMMENT ON FUNCTION public.archive_old_activities(INTEGER) IS
  'Soft-delete de activities antigas (preserva historico; activities_archive nao existe).';