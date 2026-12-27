-- Arena: venda ganha cria/avança a meta progressiva de receita e grava o alerta
-- de ultrapassagem no ranking mensal (20270320000000).
-- pre-migration: SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid WHERE c.relname = 'sales' AND t.tgname = 'trg_meta_progressiva_venda' AND NOT t.tgisinternal
-- Comportamental, dentro de BEGIN/ROLLBACK: não suja o banco.

\set ON_ERROR_STOP on

BEGIN;

SELECT pg_advisory_xact_lock(hashtext('supabase/tests/arena_metas_e_ultrapassagem_assertions.sql'));

-- auth.uid() para os gatilhos de venda que exigem usuário (award_sale_xp).
SELECT set_config(
  'request.jwt.claims',
  json_build_object(
    'sub', (SELECT auth_user_id FROM public.salespeople WHERE auth_user_id IS NOT NULL ORDER BY created_at LIMIT 1),
    'role', 'authenticated'
  )::text,
  true
);

DO $t$
DECLARE
  v_a uuid;
  v_b uuid;
  v_venda_a uuid;
  v_venda_b uuid;
  g record;
  v_n int;
BEGIN
  INSERT INTO public.salespeople (name) VALUES ('teste-arena-a') RETURNING id INTO v_a;
  INSERT INTO public.salespeople (name) VALUES ('teste-arena-b') RETURNING id INTO v_b;

  -- A ganha 12000: sobe um nível, com 2000 de excedente na meta de 13000.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-arena', 'teste-arena', 12000, 'won', v_a) RETURNING id INTO v_venda_a;

  SELECT * INTO g FROM public.progressive_goals
   WHERE salesperson_id = v_a AND goal_type = 'revenue';
  IF g.id IS NULL THEN
    RAISE EXCEPTION 'venda_ganha_nao_criou_meta_progressiva';
  END IF;
  IF g.current_level <> 2 OR g.completed_levels <> 1
     OR g.current_target <> 13000 OR g.current_progress <> 2000 THEN
    RAISE EXCEPTION 'meta_errada: nivel=% alvo=% progresso=%',
      g.current_level, g.current_target, g.current_progress;
  END IF;

  -- B nasce pendente e só conta quando vira ganha; passa A no ranking do mês.
  INSERT INTO public.sales (client_name, product_name, amount, status, salesperson_id)
  VALUES ('teste-arena', 'teste-arena', 15000, 'pending', v_b) RETURNING id INTO v_venda_b;
  IF EXISTS (SELECT 1 FROM public.progressive_goals WHERE salesperson_id = v_b) THEN
    RAISE EXCEPTION 'venda_pendente_criou_meta';
  END IF;

  UPDATE public.sales SET status = 'won' WHERE id = v_venda_b;

  SELECT count(*) INTO v_n FROM public.rank_change_notifications
   WHERE salesperson_id = v_a AND overtaken_by_id = v_b
     AND new_rank > old_rank AND context = 'monthly' AND NOT is_read;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'ultrapassagem_esperava_1_aviso_veio_%', v_n;
  END IF;
  IF EXISTS (SELECT 1 FROM public.rank_change_notifications
              WHERE salesperson_id = v_b AND overtaken_by_id = v_a) THEN
    RAISE EXCEPTION 'quem_passou_recebeu_aviso';
  END IF;

  -- Editar venda já ganha não repete aviso nem conta de novo.
  UPDATE public.sales SET notes = 'x', status = 'won' WHERE id = v_venda_b;
  SELECT count(*) INTO v_n FROM public.rank_change_notifications WHERE salesperson_id = v_a;
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'edicao_de_venda_ganha_repetiu_aviso_%', v_n;
  END IF;
  SELECT * INTO g FROM public.progressive_goals WHERE salesperson_id = v_b;
  IF g.current_progress <> 5000 OR g.completed_levels <> 1 THEN
    RAISE EXCEPTION 'meta_de_b_errada: progresso=% niveis=%', g.current_progress, g.completed_levels;
  END IF;

  -- Exclusão lógica estorna, inclusive o nível; restaurar conta uma vez só.
  UPDATE public.sales SET deleted_at = now() WHERE id = v_venda_a;
  SELECT * INTO g FROM public.progressive_goals WHERE salesperson_id = v_a;
  IF g.current_level <> 1 OR g.completed_levels <> 0
     OR g.current_target <> 10000 OR g.current_progress <> 0 THEN
    RAISE EXCEPTION 'estorno_errado: nivel=% alvo=% progresso=%',
      g.current_level, g.current_target, g.current_progress;
  END IF;
  UPDATE public.sales SET deleted_at = NULL WHERE id = v_venda_a;
  SELECT * INTO g FROM public.progressive_goals WHERE salesperson_id = v_a;
  IF g.current_level <> 2 OR g.current_progress <> 2000 THEN
    RAISE EXCEPTION 'restauracao_errada: nivel=% progresso=%', g.current_level, g.current_progress;
  END IF;

  IF has_function_privilege('authenticated', 'private.progressive_goal_apply(uuid, numeric)', 'EXECUTE') THEN
    RAISE EXCEPTION 'progressive_goal_apply_executavel_por_usuario';
  END IF;
END
$t$;

ROLLBACK;
