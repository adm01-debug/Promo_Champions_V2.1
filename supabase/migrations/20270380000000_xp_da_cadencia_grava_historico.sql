-- add_salesperson_xp somava total_xp direto, sem gravar xp_history: o gatilho de
-- cadencia (15 pontos por tarefa concluida) deixava o total maior que a soma do
-- historico, e a assercao canonical_post_migration_assertions acusa
-- salesperson_xp_divergente_do_historico.
--
-- A conta do total tem UM dono so: o gatilho tr_sync_total_xp (AFTER INSERT em
-- xp_history) soma NEW.xp_amount. Somar aqui tambem contava duas vezes (total 100
-- + 15 virava 130). Entao esta funcao NAO escreve total_xp: grava o fato e deixa
-- o gatilho somar. Depois do INSERT, le o total que o gatilho deixou e so ajusta
-- o Nivel pelas faixas de xp.level_thresholds, nunca para baixo.
CREATE OR REPLACE FUNCTION private.add_salesperson_xp(p_salesperson_id uuid, p_xp_amount integer, p_source text DEFAULT 'system'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
DECLARE
  v_caller_sp_id uuid;
  v_total integer;
  v_historico integer;
  v_nivel integer;
  v_thresholds jsonb;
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

  IF NOT EXISTS (
    SELECT 1 FROM public.salesperson_xp WHERE salesperson_id = p_salesperson_id
  ) THEN
    RETURN FALSE;
  END IF;

  -- O fato. Quem soma no total e o gatilho tr_sync_total_xp, uma vez so.
  INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, description)
  VALUES (p_salesperson_id, p_xp_amount, p_source, 'Cadencia: ' || p_source);

  -- O Nivel sai do total, pelas faixas configuradas. Nunca desce: quem ja subiu
  -- de nivel numa faixa antiga nao perde o nivel por uma mudanca de tabela.
  SELECT total_xp, (SELECT COALESCE(SUM(xp_amount), 0) FROM public.xp_history
                     WHERE salesperson_id = p_salesperson_id)
    INTO v_total, v_historico
    FROM public.salesperson_xp
   WHERE salesperson_id = p_salesperson_id;

  SELECT value INTO v_thresholds FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  v_nivel := GREATEST(
    (SELECT count(*) FROM jsonb_array_elements_text(v_thresholds) AS t(v)
      WHERE v::numeric <= v_total),
    1);

  UPDATE public.salesperson_xp
     SET current_level = GREATEST(current_level, v_nivel),
         updated_at = now()
   WHERE salesperson_id = p_salesperson_id;

  RETURN TRUE;
END;
$function$;
