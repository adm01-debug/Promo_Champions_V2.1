CREATE OR REPLACE FUNCTION private.fn_trava_percentual_comissao_fechada()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  NEW.percentage := OLD.percentage;
  NEW.rule_id := OLD.rule_id;
  NEW.commission_amount := CASE WHEN OLD.status = 'paid' THEN OLD.commission_amount
                                ELSE round(NEW.base_amount * OLD.percentage / 100, 2) END;
  RETURN NEW;
END;
$function$
