-- Registra em xp_history o XP creditado ao total sem linha no historico (o
-- add_salesperson_xp antigo somava sem gravar) e deixa o total igual a soma do
-- historico, que e a fonte de verdade. Nada e apagado e nenhum ponto e
-- baixado sem prova do fato: a linha gravada e exatamente a diferenca.
-- O total e escrito DEPOIS do INSERT porque tr_sync_total_xp soma cada linha
-- nova ao total; sem isso a diferenca seria contada duas vezes.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    WITH soma AS MATERIALIZED (
      SELECT salesperson_id, SUM(xp_amount) AS soma
        FROM public.xp_history
       GROUP BY salesperson_id
      OFFSET 0
    )
    SELECT s.salesperson_id, s.total_xp - COALESCE(h.soma, 0) AS falta
      FROM public.salesperson_xp s
      LEFT JOIN soma h ON h.salesperson_id = s.salesperson_id
     WHERE s.total_xp - COALESCE(h.soma, 0) > 0
       AND NOT EXISTS (
         SELECT 1 FROM public.xp_history x
          WHERE x.salesperson_id = s.salesperson_id
            AND x.source_id = 'cadencia:registro-recuperado'
       )
  LOOP
    INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
    VALUES (
      r.salesperson_id,
      r.falta::integer,
      'quote_cadence_task',
      'cadencia:registro-recuperado',
      'Registro recuperado: XP creditado pela cadencia sem linha no historico'
    );

    UPDATE public.salesperson_xp
       SET total_xp = (SELECT COALESCE(SUM(xp_amount), 0) FROM public.xp_history
                        WHERE salesperson_id = r.salesperson_id)
     WHERE salesperson_id = r.salesperson_id;
  END LOOP;
END;
$$;
