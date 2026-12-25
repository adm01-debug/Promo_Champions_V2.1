-- Ajuste de XP do admin chega ao placar do vendedor.
-- pre-migration: SELECT count(*) FROM pg_trigger WHERE tgname = 'tr_lancar_ajuste_de_xp'
BEGIN;
DO $t$
DECLARE
  v_login uuid := gen_random_uuid();
  v_vendedor uuid;
  v_total int;
  v_tarefa uuid;
  v_catalogo uuid;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (v_login, 'xp-admin@probe.test');
  SELECT id INTO v_vendedor FROM public.salespeople WHERE auth_user_id = v_login;
  IF v_vendedor IS NULL THEN
    INSERT INTO public.salespeople (name, email, auth_user_id)
    VALUES ('XP Admin', 'xp-admin@probe.test', v_login) RETURNING id INTO v_vendedor;
  END IF;
  DELETE FROM public.salesperson_xp WHERE salesperson_id = v_vendedor;

  INSERT INTO public.xp_adjustments (user_id, amount, reason, source, adjusted_by)
  VALUES (v_login, 120, 'bonus de teste', 'manual', v_login);
  INSERT INTO public.xp_adjustments (user_id, amount, reason, source, adjusted_by)
  VALUES (v_login, -20, 'desconto de teste', 'manual', v_login);

  SELECT total_xp INTO v_total FROM public.salesperson_xp WHERE salesperson_id = v_vendedor;
  IF v_total IS DISTINCT FROM 100 THEN
    RAISE EXCEPTION 'xp_do_admin_nao_chegou: %', v_total;
  END IF;

  IF (SELECT current_level FROM public.salesperson_xp WHERE salesperson_id = v_vendedor) < 2 THEN
    RAISE EXCEPTION 'nivel_nao_acompanhou_o_xp';
  END IF;

  -- Mesma tarefa aprovada duas vezes soma uma so vez.
  INSERT INTO public.task_catalog (title, description, xp_reward)
  VALUES ('tarefa de teste', 'x', 30) RETURNING id INTO v_catalogo;
  INSERT INTO public.task_assignments (catalog_id, assigned_to, assigned_by)
  VALUES (v_catalogo, v_login, v_login) RETURNING id INTO v_tarefa;
  FOR i IN 1..2 LOOP
    INSERT INTO public.xp_adjustments
      (user_id, amount, reason, source, related_assignment_id, adjusted_by)
    VALUES (v_login, 30, 'tarefa', 'task_approval', v_tarefa, v_login);
  END LOOP;
  SELECT total_xp INTO v_total FROM public.salesperson_xp WHERE salesperson_id = v_vendedor;
  IF v_total IS DISTINCT FROM 130 THEN
    RAISE EXCEPTION 'xp_de_tarefa_contado_duas_vezes: %', v_total;
  END IF;

  -- Usuario sem cadastro de vendedor nao quebra o ajuste.
  INSERT INTO public.xp_adjustments (user_id, amount, reason, source, adjusted_by)
  VALUES (gen_random_uuid(), 5, 'sem vendedor', 'manual', v_login);
END
$t$;
ROLLBACK;
