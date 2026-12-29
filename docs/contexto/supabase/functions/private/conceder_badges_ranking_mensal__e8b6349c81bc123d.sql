CREATE OR REPLACE FUNCTION private.conceder_badges_ranking_mensal(p_mes date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_mes timestamp;
  v_inicio timestamptz;
  v_fim timestamptz;
  v_total integer := 0;
  r record;
BEGIN
  v_mes := COALESCE(
    date_trunc('month', p_mes::timestamp),
    date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '1 month'
  );
  v_inicio := v_mes AT TIME ZONE 'America/Sao_Paulo';
  v_fim := (v_mes + interval '1 month') AT TIME ZONE 'America/Sao_Paulo';

  IF private.badges_desde() IS NULL OR v_inicio < private.badges_desde() OR v_fim > now() THEN
    RETURN 0;
  END IF;

  FOR r IN
    SELECT s.salesperson_id,
           rank() OVER (ORDER BY sum(s.amount) DESC, count(*) DESC) AS posicao
      FROM private.sales_reais s
      JOIN public.salespeople p ON p.id = s.salesperson_id AND p.is_active
     WHERE s.status IN ('completed', 'won', 'closed')
       AND s.deleted_at IS NULL
       AND COALESCE(s.closed_at, s.updated_at) >= v_inicio
       AND COALESCE(s.closed_at, s.updated_at) < v_fim
     GROUP BY s.salesperson_id
  LOOP
    IF r.posicao = 1 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_rank_1', 1);
    END IF;
    IF r.posicao <= 3 THEN
      v_total := v_total + private.conceder_badges(r.salesperson_id, 'monthly_top_3', 1);
    END IF;
  END LOOP;

  RETURN v_total;
END;
$function$
