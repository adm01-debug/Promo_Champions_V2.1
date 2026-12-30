-- add_salesperson_xp somava total_xp direto, sem gravar xp_history: o gatilho de
-- cadencia (15 pontos por tarefa concluida) deixava o total maior que a soma do
-- historico, e a assercao canonical_post_migration_assertions acusa
-- salesperson_xp_divergente_do_historico. Agora o fato entra no historico na
-- mesma transacao e o total e escrito a partir dele, no mesmo padrao de
-- award_sale_xp e award_salesperson_xp (que funcionam com tr_sync_total_xp).
-- Quando so um dos gatilhos da cadencia esta ativo, nao ha soma dobrada.
CREATE OR REPLACE FUNCTION private.add_salesperson_xp(p_salesperson_id uuid, p_xp_amount integer, p_source text DEFAULT 'system'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_caller_sp_id uuid;
  v_level_base numeric;
  v_old_xp integer;
  v_new_xp integer;
  v_new_level integer;
BEGIN
  v_caller_sp_id := get_current_salesperson_id();

  -- Only the salesperson themselves or admin/manager can add XP
  IF v_caller_sp_id != p_salesperson_id AND NOT is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Validate positive increment
  IF p_xp_amount <= 0 OR p_xp_amount > 10000 THEN
    RAISE EXCEPTION 'Invalid XP amount (must be 1-10000)';
  END IF;

  v_level_base := public.get_app_config_number('xp.level_base', 1000);

  SELECT total_xp INTO v_old_xp
    FROM public.salesperson_xp
   WHERE salesperson_id = p_salesperson_id;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_new_xp := v_old_xp + p_xp_amount;
  v_new_level := GREATEST(1, 1 + floor(v_new_xp / v_level_base)::int);

  -- 1) o total. Se tr_sync_total_xp estiver ativo (producao), quem grava o total
  --    e o INSERT do historico abaixo; aqui ele fica igual ao resultado final.
  UPDATE public.salesperson_xp
     SET total_xp = v_new_xp + CASE WHEN EXISTS (
             SELECT 1 FROM pg_trigger t
              WHERE t.tgrelid = 'public.xp_history'::regclass
                AND t.tgname = 'tr_sync_total_xp'
                AND t.tgenabled <> 'D'
           ) THEN 0 ELSE p_xp_amount END,
         current_level = v_new_level,
         updated_at = now()
   WHERE salesperson_id = p_salesperson_id;

  -- 2) o fato. E este INSERT que fecha a conta quando o gatilho esta ativo.
  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, description)
  VALUES (p_salesperson_id, p_xp_amount, p_source, 'Cadencia: ' || p_source);

  UPDATE public.salesperson_xp
     SET current_level = GREATEST(current_level, v_new_level)
   WHERE salesperson_id = p_salesperson_id;

  RETURN TRUE;
END;
$function$;
