CREATE OR REPLACE FUNCTION public.cadencias_ativas_para_gifts()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'cadence_id', c.id,
    'nome', c.name,
    'descricao', c.description,
    'versao', c.version,
    'tipo', c.cadence_type,
    'horario', jsonb_build_object(
      'inicio', c.allowed_start,
      'fim', c.allowed_end,
      'dias', c.allowed_weekdays,
      'fuso', c.timezone
    ),
    'paradas', jsonb_build_object(
      'respondeu', c.stop_on_reply,
      'ganhou', c.stop_on_won,
      'perdeu', c.stop_on_lost,
      'descadastrou', c.stop_on_unsubscribe
    ),
    'passos', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'ordem', s.step_order,
        'dia', s.day_number,
        'intervalo_horas', s.offset_hours,
        'canal', CASE
          WHEN s.action_type::text = 'email' THEN 'email'
          WHEN s.action_type::text = 'whatsapp' THEN 'whatsapp'
          ELSE 'tarefa'
        END,
        'acao', s.action_type,
        'titulo', s.title,
        'modelo', s.template_content,
        'encerra', s.encerra_cadencia
      ) ORDER BY s.step_order, s.id)
      FROM public.cadence_steps s WHERE s.cadence_id = c.id
    ), '[]'::jsonb)
  ) ORDER BY c.name), '[]'::jsonb)
  FROM public.cadences c
  WHERE c.is_active;
$function$
