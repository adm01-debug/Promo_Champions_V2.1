CREATE OR REPLACE FUNCTION private.registra_desfecho_da_venda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_outcome text;
  v_reason text;
  v_notes text;
BEGIN
  v_outcome := CASE NEW.deal_status
                 WHEN 'completed' THEN 'won'
                 WHEN 'lost'      THEN 'lost'
                 ELSE NULL
               END;

  -- Saiu de um status terminal: o desfecho anterior deixou de valer.
  IF v_outcome IS NULL THEN
    IF TG_OP = 'UPDATE' THEN
      DELETE FROM public.deal_outcomes WHERE sale_id = NEW.id;
    END IF;
    RETURN NEW;
  END IF;

  -- Venda em lixeira (soft delete) nao vira desfecho.
  IF NEW.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Vocabulario que win_loss_analyses ja usa para o que nao foi classificado:
  -- perda sem motivo = 'Nao informado'; ganho = 'Nao classificado', porque o
  -- produto nao pergunta o motivo do ganho em lugar nenhum. Inventar um rotulo
  -- de ganho aqui seria dado falso no relatorio.
  IF v_outcome = 'lost' THEN
    v_reason := COALESCE(NULLIF(btrim(NEW.loss_reason), ''), 'Não informado');
  ELSE
    v_reason := 'Não classificado';
  END IF;

  v_notes := NULLIF(btrim(COALESCE(NEW.notes, '')), '');

  UPDATE public.deal_outcomes
     SET reason = v_reason,
         notes = v_notes,
         salesperson_id = NEW.salesperson_id
   WHERE sale_id = NEW.id
     AND outcome = v_outcome;

  IF NOT FOUND THEN
    INSERT INTO public.deal_outcomes (sale_id, salesperson_id, outcome, reason, notes)
    VALUES (NEW.id, NEW.salesperson_id, v_outcome, v_reason, v_notes);
  END IF;

  -- Ganhou depois de ter sido perdido (ou o contrario): so um desfecho vale.
  DELETE FROM public.deal_outcomes
   WHERE sale_id = NEW.id
     AND outcome <> v_outcome;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'desfecho da venda % nao registrado: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
