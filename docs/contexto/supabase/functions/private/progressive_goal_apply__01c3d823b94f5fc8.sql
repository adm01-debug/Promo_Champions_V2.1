CREATE OR REPLACE FUNCTION private.progressive_goal_apply(p_salesperson_id uuid, p_delta numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  g public.progressive_goals%ROWTYPE;
  v_voltas integer := 0;
BEGIN
  IF p_delta = 0 THEN
    RETURN;
  END IF;

  IF p_delta > 0 THEN
    INSERT INTO public.progressive_goals (salesperson_id, goal_type)
    VALUES (p_salesperson_id, 'revenue')
    ON CONFLICT (salesperson_id, goal_type) DO NOTHING;
  END IF;

  SELECT * INTO g
    FROM public.progressive_goals
   WHERE salesperson_id = p_salesperson_id AND goal_type = 'revenue'
     FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  g.current_progress := g.current_progress + p_delta;

  -- Sobe de nivel (uma venda grande pode subir varios).
  WHILE g.current_target > 0 AND g.current_progress >= g.current_target AND v_voltas < 200 LOOP
    g.current_progress := g.current_progress - g.current_target;
    g.current_level := g.current_level + 1;
    g.completed_levels := g.completed_levels + 1;
    g.current_target := round(g.current_target * g.multiplier);
    v_voltas := v_voltas + 1;
  END LOOP;

  -- Estorno: devolve o nivel que a venda cancelada tinha concluido.
  WHILE g.current_progress < 0 AND g.completed_levels > 0 AND g.multiplier > 0 LOOP
    g.completed_levels := g.completed_levels - 1;
    g.current_level := g.current_level - 1;
    g.current_target := round(g.current_target / g.multiplier);
    g.current_progress := g.current_progress + g.current_target;
  END LOOP;

  UPDATE public.progressive_goals
     SET current_progress = GREATEST(g.current_progress, 0),
         current_target = g.current_target,
         current_level = g.current_level,
         completed_levels = g.completed_levels,
         updated_at = now()
   WHERE id = g.id;
END;
$function$
