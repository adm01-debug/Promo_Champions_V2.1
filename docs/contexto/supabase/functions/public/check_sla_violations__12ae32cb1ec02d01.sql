CREATE OR REPLACE FUNCTION public.check_sla_violations()
 RETURNS TABLE(processed integer, new_warnings integer, new_violations integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _row RECORD;
  _hours NUMERIC;
  _new_status TEXT;
  _processed INT := 0;
  _warnings INT := 0;
  _violations INT := 0;
BEGIN
  FOR _row IN
    SELECT s.id AS sale_id,
           COALESCE(hh.stage, s.stage, s.status) AS stage,
           COALESCE(hh.entered_at, s.updated_at) AS entered_at,
           p.id AS policy_id,
           p.max_hours,
           p.warning_hours
    FROM private.sales_reais s
    LEFT JOIN LATERAL (
      SELECT h.stage, h.entered_at
      FROM public.deal_stage_history h
      WHERE h.sale_id = s.id
      ORDER BY h.entered_at DESC
      LIMIT 1
    ) hh ON true
    JOIN public.sla_policies p
      ON p.stage = COALESCE(hh.stage, s.stage, s.status)
     AND p.is_active = true
    WHERE s.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled')
  LOOP
    _processed := _processed + 1;
    _hours := EXTRACT(EPOCH FROM (now() - _row.entered_at)) / 3600.0;

    IF _hours >= _row.max_hours THEN
      _new_status := 'violated';
    ELSIF _hours >= _row.warning_hours THEN
      _new_status := 'warning';
    ELSE
      CONTINUE;
    END IF;

    -- Violacao ja resolvida DEPOIS da entrada no estagio atual nao volta: e o
    -- que faz o botao "Resolver" da tela valer alguma coisa.
    IF EXISTS (
      SELECT 1
      FROM public.sla_violations v
      WHERE v.sale_id = _row.sale_id
        AND v.stage = _row.stage
        AND v.resolved_at IS NOT NULL
        AND v.resolved_at > _row.entered_at
    ) THEN
      CONTINUE;
    END IF;

    INSERT INTO public.sla_violations (sale_id, policy_id, stage, hours_in_stage, status)
    VALUES (_row.sale_id, _row.policy_id, _row.stage, _hours, _new_status)
    ON CONFLICT (sale_id, stage) WHERE resolved_at IS NULL
    DO UPDATE SET
      policy_id = EXCLUDED.policy_id,
      hours_in_stage = EXCLUDED.hours_in_stage,
      status = EXCLUDED.status;

    IF _new_status = 'warning' THEN _warnings := _warnings + 1;
    ELSE _violations := _violations + 1; END IF;
  END LOOP;

  RETURN QUERY SELECT _processed, _warnings, _violations;
END;
$function$
