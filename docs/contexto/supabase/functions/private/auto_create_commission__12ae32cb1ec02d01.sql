CREATE OR REPLACE FUNCTION private.auto_create_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rule_percentage NUMERIC(5,2);
  v_rule_id UUID;
  v_commission_amount NUMERIC(12,2);
BEGIN
  -- Only trigger on completed sales with a salesperson
  IF NEW.deal_status != 'completed' OR NEW.salesperson_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Skip if commission already exists for this sale
  IF EXISTS (SELECT 1 FROM public.commissions WHERE sale_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  -- Fonte unica de regra: override do mes > regra do vendedor > categoria > valor.
  SELECT r.rule_id, r.percentage
    INTO v_rule_id, v_rule_percentage
    FROM private.fn_commission_rule_for(
      NEW.salesperson_id, NEW.category, NEW.amount,
      COALESCE(NEW.closed_at, NEW.created_at)::date
    ) AS r;

  IF v_rule_percentage IS NULL THEN
    -- Sem regra configurada: vale a taxa cadastrada no vendedor.
    SELECT s.commission_rate INTO v_rule_percentage
      FROM public.salespeople s
     WHERE s.id = NEW.salesperson_id
       AND s.commission_rate IS NOT NULL
       AND s.commission_rate > 0;
    v_rule_id := NULL;
  END IF;

  -- Ultimo recurso: vendedor sem taxa cadastrada.
  IF v_rule_percentage IS NULL THEN
    v_rule_percentage := 5.00;
  END IF;

  v_commission_amount := ROUND(NEW.amount * v_rule_percentage / 100, 2);

  INSERT INTO public.commissions (
    sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status
  ) VALUES (
    NEW.id, NEW.salesperson_id, v_rule_id, NEW.amount, v_rule_percentage, v_commission_amount, 'pending'
  );

  RETURN NEW;
END;
$function$
