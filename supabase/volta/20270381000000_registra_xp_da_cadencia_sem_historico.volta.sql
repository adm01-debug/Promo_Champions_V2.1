-- Desfaz a 20270381000000: tira a linha de registro recuperado e devolve o
-- total ao valor que estava antes (o total anterior e exatamente a soma do
-- historico sem essa linha, porque a migration so acrescentou a diferenca).
-- Apaga APENAS as linhas com source_id 'cadencia:registro-recuperado'.
DO $$
DECLARE
  r record;
  v_thresholds jsonb;
BEGIN
  SELECT value INTO v_thresholds FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  FOR r IN
    SELECT salesperson_id, xp_amount
      FROM public.xp_history
     WHERE source_id = 'cadencia:registro-recuperado'
  LOOP
    DELETE FROM public.xp_history
     WHERE salesperson_id = r.salesperson_id
       AND source_id = 'cadencia:registro-recuperado';

    UPDATE public.salesperson_xp
       SET total_xp = (SELECT COALESCE(SUM(xp_amount), 0) FROM public.xp_history
                        WHERE salesperson_id = r.salesperson_id)
     WHERE salesperson_id = r.salesperson_id;

    UPDATE public.salesperson_xp
       SET current_level = GREATEST(
             (SELECT count(*) FROM jsonb_array_elements_text(v_thresholds) AS t(v)
               WHERE v::numeric <= total_xp),
             1)
     WHERE salesperson_id = r.salesperson_id;
  END LOOP;
END;
$$;
