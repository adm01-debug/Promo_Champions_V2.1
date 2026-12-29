CREATE OR REPLACE FUNCTION private.tg_quotes_item_sem_valor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_aprovados constant text[] := ARRAY['approved', 'accepted', 'won', 'converted'];
  v_espera jsonb;
  v_caiu   boolean := false;
BEGIN
  -- Cortesia e decisao da gestao. O Gifts chega sem usuario logado.
  IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() AND EXISTS (
       SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.items) = 'array' THEN NEW.items ELSE '[]' END) n(x)
        WHERE n.x->'cortesia' = 'true'::jsonb
          AND NOT (TG_OP = 'UPDATE' AND COALESCE(OLD.items, '[]') @> jsonb_build_array(n.x))) THEN
    RAISE EXCEPTION '[CORTESIA_SO_GESTAO] So a gestao marca um item como cortesia.' USING ERRCODE = '42501';
  END IF;
  IF auth.uid() IS NOT NULL AND NOT public.pode_aprovar_comercial() AND (
       CASE WHEN TG_OP = 'INSERT' THEN private.itens_marcas_do_valor(NEW.items, false) <> '[]'::jsonb
            ELSE (OLD.external_quote_id IS NOT NULL AND NEW.external_quote_id IS DISTINCT FROM OLD.external_quote_id)
              OR private.itens_marcas_do_valor(NEW.items, OLD.external_quote_id IS NOT NULL) <> private.itens_marcas_do_valor(OLD.items, OLD.external_quote_id IS NOT NULL) END) THEN
    RAISE EXCEPTION '[CONFIRMACAO_SO_GESTAO] So Compras, pelo Gifts, ou a gestao confirma o valor de um item.' USING ERRCODE = '42501';
  END IF;

  NEW.provas_superadas := CASE WHEN TG_OP = 'UPDATE' THEN OLD.provas_superadas ELSE '{}' END;
  NEW.aprovacao_em_espera := CASE WHEN TG_OP = 'UPDATE' THEN OLD.aprovacao_em_espera END;
  IF NEW.aprovacao_em_espera IS NOT NULL THEN
    IF NEW.total_value IS DISTINCT FROM OLD.total_value THEN
      v_caiu := true;
    ELSIF NEW.status = 'expired' AND auth.uid() IS NULL THEN
      NEW.status := OLD.status;
    ELSIF NEW.status = ANY (c_aprovados) AND NEW.approval_evidence_id IS NOT DISTINCT FROM OLD.approval_evidence_id THEN
      -- A mesma aprovacao tenta se completar: so vale se o orcamento ainda for o que o cliente viu.
      v_caiu := OLD.aprovacao_em_espera->>'retrato' IS DISTINCT FROM private.orcamento_retrato(NEW);
      IF NOT v_caiu THEN
        IF private.orcamento_itens_a_confirmar(NEW) = '[]'::jsonb THEN
          NEW.aprovacao_em_espera := NULL;
        ELSE
          NEW.status := 'sent';
          NEW.approved_at := NULL;
          NEW.approved_by := NULL;
        END IF;
        RETURN NEW;
      END IF;
    ELSIF NEW.status <> ALL (c_aprovados || ARRAY['sent']) THEN
      NEW.aprovacao_em_espera := NULL;
    END IF;
  END IF;
  IF v_caiu THEN
    NEW.aprovacao_em_espera := NULL;
    NEW.provas_superadas := array_append(OLD.provas_superadas, OLD.approval_evidence_id);
    -- Aprovacao nova, com outra prova, chegando junto: segue adiante e e conferida como qualquer outra.
    IF NEW.approval_evidence_id IS NOT DISTINCT FROM OLD.approval_evidence_id THEN
      NEW.approval_evidence_id := NULL;
      IF NEW.status = ANY (c_aprovados) THEN
        NEW.status := 'sent';
        NEW.approved_at := NULL;
        NEW.approved_by := NULL;
      END IF;
      RETURN NEW;
    END IF;
  END IF;
  IF NOT (NEW.status = ANY (c_aprovados)) OR (TG_OP = 'UPDATE' AND OLD.status = ANY (c_aprovados)) THEN
    RETURN NEW;
  END IF;

  IF cardinality(NEW.provas_superadas) > 0 AND EXISTS (
       SELECT 1 FROM public.quote_client_approval_evidence n JOIN public.quote_client_approval_evidence v ON v.id = ANY (NEW.provas_superadas)
        WHERE n.id = NEW.approval_evidence_id AND (v.id = n.id OR v.file_sha256 = n.file_sha256 OR v.message_id = n.message_id)) THEN
    RAISE EXCEPTION '[PROVA_DE_OUTRA_VERSAO] O orcamento mudou depois deste e-mail. Anexe a nova aprovacao do cliente.' USING ERRCODE = 'check_violation';
  END IF;

  v_espera := private.orcamento_itens_a_confirmar(NEW);
  IF v_espera = '[]'::jsonb THEN
    NEW.aprovacao_em_espera := NULL;
    RETURN NEW;
  END IF;
  -- A prova do cliente fica ligada ao orcamento; a aprovacao so conta quando se completar.
  NEW.aprovacao_em_espera := jsonb_build_object('status', NEW.status, 'desde', now(), 'por', auth.uid(), 'itens', v_espera, 'retrato', private.orcamento_retrato(NEW));
  NEW.status := 'sent';
  NEW.approved_at := NULL;
  NEW.approved_by := NULL;
  RETURN NEW;
END;
$function$
