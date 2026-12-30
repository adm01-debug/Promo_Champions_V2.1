-- Registers the cadence XP that was credited to the total without an
-- xp_history row. Nothing is deleted and no point is lowered: only the missing
-- fact is written, so the total and the history agree.
INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
SELECT
  s.salesperson_id,
  (s.total_xp - COALESCE(h.soma, 0))::integer,
  'quote_cadence_task',
  'cadencia:registro-recuperado',
  'Registro recuperado: XP creditado pela cadencia sem linha no historico'
FROM public.salesperson_xp s
LEFT JOIN (
  SELECT salesperson_id, SUM(xp_amount) AS soma
    FROM public.xp_history
   GROUP BY salesperson_id
) h ON h.salesperson_id = s.salesperson_id
WHERE s.total_xp <> COALESCE(h.soma, 0)
  AND s.total_xp - COALESCE(h.soma, 0) > 0
  AND NOT EXISTS (
    SELECT 1 FROM public.xp_history x
     WHERE x.salesperson_id = s.salesperson_id
       AND x.source_id = 'cadencia:registro-recuperado'
  );
