CREATE OR REPLACE FUNCTION private.flag_commission_for_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_reason text;
  v_is_first_close boolean;
BEGIN
  -- Evento de primeiro fechamento: handle_sale_commissions ainda vai criar
  -- a comissao nesta mesma transacao (ou ja criou, se o trigger dele correu
  -- antes pela ordem alfabetica) — nao sinalizar o nascimento da comissao
  -- como se fosse uma revisao necessaria.
  -- Mesma expressao de private.handle_sale_commissions() (etapa 067), de
  -- proposito: precisa concordar bit a bit com a condicao que cria a
  -- comissao, inclusive o NULL-propagation quando deal_status ainda nao
  -- existe (venda pre-etapa que nao tenha a coluna GENERATED populada).
  v_is_first_close := COALESCE(
    (NEW.status IN ('completed', 'won') OR NEW.deal_status = 'completed')
    AND (OLD.status NOT IN ('completed', 'won') AND OLD.deal_status != 'completed'),
    false
  );

  IF v_is_first_close THEN
    RETURN NEW;
  END IF;

  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND NEW.deleted_at IS NOT NULL THEN
    v_reason := 'Venda excluída (soft delete) em ' || to_char(NEW.deleted_at, 'DD/MM/YYYY HH24:MI');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    v_reason := 'Status da venda mudou de "' || OLD.status || '" para "' || NEW.status || '"';
  ELSIF NEW.amount IS DISTINCT FROM OLD.amount THEN
    v_reason := 'Valor da venda mudou de ' || OLD.amount::text || ' para ' || NEW.amount::text;
  END IF;

  IF v_reason IS NOT NULL THEN
    UPDATE public.commissions
       SET needs_review = true,
           review_reason = v_reason
     WHERE sale_id = NEW.id
       AND status IN ('pending', 'approved');
  END IF;

  RETURN NEW;
END;
$function$
