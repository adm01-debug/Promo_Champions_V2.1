CREATE OR REPLACE FUNCTION public.encerrar_cadencias_no_prazo(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_puladas integer;
BEGIN
  -- Só a edge process-cadence-tasks (service_role) chama: os grants abaixo
  -- tiram anon/authenticated. Idempotente: na segunda rodada não sobra
  -- tarefa pendente além do passo de encerramento.
  WITH vencidas AS (
    SELECT ct.prospect_cadence_id, ct.id AS tarefa_final
    FROM public.cadence_tasks ct
    JOIN public.cadence_steps cs ON cs.id = ct.cadence_step_id
    JOIN public.prospect_cadences pc ON pc.id = ct.prospect_cadence_id
    WHERE cs.encerra_cadencia
      AND pc.status = 'active'
      AND ct.status = 'pending'
      AND COALESCE(
            ct.scheduled_at <= p_agora,
            ct.scheduled_date <= (p_agora AT TIME ZONE 'America/Sao_Paulo')::date
          )
  ),
  puladas AS (
    UPDATE public.cadence_tasks t
    SET status = 'skipped',
        notes = concat_ws(' ', t.notes, '[cadência encerrada: validade de 7 dias da proposta (RN-05)]'),
        updated_at = now()
    FROM vencidas v
    WHERE t.prospect_cadence_id = v.prospect_cadence_id
      AND t.status = 'pending'
      AND t.id <> v.tarefa_final
      AND NOT EXISTS (SELECT 1 FROM vencidas v2 WHERE v2.tarefa_final = t.id)
    RETURNING t.id
  )
  SELECT count(*)::integer INTO v_puladas FROM puladas;

  RETURN v_puladas;
END;
$function$
