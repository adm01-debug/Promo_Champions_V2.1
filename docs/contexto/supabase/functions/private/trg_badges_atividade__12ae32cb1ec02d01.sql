CREATE OR REPLACE FUNCTION private.trg_badges_atividade()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_desde timestamptz;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_dias bigint;
BEGIN
  v_desde := private.badges_desde();

  WITH dias AS (
    SELECT DISTINCT (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia
      FROM public.activities a
     WHERE a.salesperson_id = NEW.salesperson_id
       AND a.deleted_at IS NULL
       AND a.created_at >= v_desde
       AND (a.created_at AT TIME ZONE 'America/Sao_Paulo')::date <= v_hoje
  ), numerados AS (
    SELECT dia, (row_number() OVER (ORDER BY dia DESC))::int AS n FROM dias
  )
  SELECT count(*) INTO v_dias FROM numerados WHERE dia = v_hoje - (n - 1);

  PERFORM private.conceder_badges(NEW.salesperson_id, 'streak_days', v_dias);
  PERFORM private.conceder_badges(NEW.salesperson_id, 'active_days', v_dias);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'badges de atividade falharam para %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
