CREATE OR REPLACE FUNCTION public.capture_salesperson_telemetry()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_linhas integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'Sem permissão para capturar telemetria' USING ERRCODE = '42501';
  END IF;

  WITH metricas(tipo, metrica) AS (
    VALUES ('call'::public.activity_type, 'ligacoes_dia'),
           ('email'::public.activity_type, 'emails_dia'),
           ('meeting'::public.activity_type, 'reunioes_dia'),
           ('whatsapp'::public.activity_type, 'whatsapp_dia')
  ),
  base AS (
    SELECT sp.id AS salesperson_id, m.tipo, m.metrica
    FROM public.salespeople sp
    CROSS JOIN metricas m
  ),
  contagem AS (
    SELECT b.salesperson_id, b.metrica,
           count(a.id)::integer AS total
    FROM base b
    LEFT JOIN public.activities a
      ON a.salesperson_id = b.salesperson_id
     AND a.activity_type = b.tipo
     AND a.deleted_at IS NULL
     AND a.created_at >= now() - interval '24 hours'
    GROUP BY b.salesperson_id, b.metrica
  ),
  novos AS (
    SELECT c.salesperson_id, c.metrica, c.total
    FROM contagem c
    WHERE NOT EXISTS (
      SELECT 1 FROM public.salesperson_performance_telemetry t
      WHERE t.salesperson_id = c.salesperson_id
        AND t.metric_type = c.metrica
        AND t.captured_at::date = current_date
    )
  ),
  ins AS (
    INSERT INTO public.salesperson_performance_telemetry
      (salesperson_id, metric_type, metric_value, captured_at)
    SELECT salesperson_id, metrica, total, now() FROM novos
    RETURNING 1
  )
  SELECT count(*) INTO v_linhas FROM ins;

  RETURN v_linhas;
END;
$function$
