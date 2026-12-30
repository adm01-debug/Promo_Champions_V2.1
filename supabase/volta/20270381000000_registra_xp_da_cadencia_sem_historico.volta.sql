-- Desfaz a 20270381000000: tira a linha de registro recuperado e devolve o
-- total ao valor que estava antes (o total anterior e exatamente a soma do
-- historico sem essa linha, porque a migration so acrescentou a diferenca).
-- Apaga APENAS as linhas com source_id 'cadencia:registro-recuperado'.
DO $$
DECLARE
  r record;
BEGIN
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
  END LOOP;
END;
$$;
