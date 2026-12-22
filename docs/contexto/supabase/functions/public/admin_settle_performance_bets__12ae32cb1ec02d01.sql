CREATE OR REPLACE FUNCTION public.admin_settle_performance_bets()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_start timestamptz := now();
    v_won integer;
    v_lost integer;
BEGIN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
        RAISE EXCEPTION 'Apenas admin pode liquidar apostas' USING ERRCODE = '42501';
    END IF;

    PERFORM private.settle_performance_bets();

    -- now() e fixo na transacao: resolved_at = v_start identifica o que esta chamada liquidou.
    SELECT count(*) FILTER (WHERE status = 'won'),
           count(*) FILTER (WHERE status = 'lost')
      INTO v_won, v_lost
      FROM public.performance_bets
     WHERE resolved_at >= v_start;

    RETURN jsonb_build_object('won', COALESCE(v_won, 0), 'lost', COALESCE(v_lost, 0));
END;
$function$
