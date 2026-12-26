CREATE OR REPLACE FUNCTION private.conceder_badges(p_salesperson_id uuid, p_condicao text, p_valor bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total integer;
BEGIN
  WITH novos AS (
    INSERT INTO public.salesperson_badges (salesperson_id, badge_id)
    SELECT p_salesperson_id, cb.id
      FROM public.collectible_badges cb
     WHERE cb.unlock_condition = p_condicao
       AND cb.unlock_threshold <= p_valor
    ON CONFLICT (salesperson_id, badge_id) DO NOTHING
    RETURNING badge_id
  ), xp AS (
    INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
    SELECT p_salesperson_id, cb.xp_reward, 'badge', cb.id::text, 'Badge: ' || cb.name
      FROM novos n
      JOIN public.collectible_badges cb ON cb.id = n.badge_id
     WHERE cb.xp_reward > 0
  )
  SELECT count(*) INTO v_total FROM novos;
  RETURN v_total;
END;
$function$
