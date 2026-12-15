-- Kit de horas uteis, bloqueio 6 do reexame e item 2 do primeiro CORRIGIR.
--
-- A conta desta migration NAO repete a do DP (RB-043/DEC-02): ela chama a mesma
-- funcao que o resto do banco usa, public.calcular_prazo_util(horas, de), e le o
-- expediente do calendario do Departamento Pessoal quando ele esta publicado em
-- public.feriados (dias sem expediente). Sem expediente publicado, vale o padrao
-- seg-sex 08:00-18:00 America/Sao_Paulo, o mesmo de EXPEDIENTE em
-- supabase/functions/_shared/calendario-horas-uteis.ts.
--
-- Dois consertos:
--   1. o instante nao e mais descartado: cadencia_toques_agendados devolve o
--      scheduled_at calculado (o motor gravava 10:00 fixo);
--   2. horario no fuso de negocio, nao no fuso do servidor.
BEGIN;

DROP FUNCTION IF EXISTS public.cadencia_toques_agendados(uuid);

CREATE OR REPLACE FUNCTION public.cadencia_toques_agendados(p_prospect_cadence_id uuid)
RETURNS TABLE (
  cadence_step_id uuid,
  channel text,
  scheduled_at timestamptz,
  scheduled_date date
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_inscricao record;
  v_inicio    timestamptz;
  v_eh_feriado boolean;
BEGIN
  SELECT pc.id,
         pc.enrolled_at,
         pc.started_at,
         c.janela_hora_inicio,
         c.janela_hora_fim,
         c.dias_semana
    INTO v_inscricao
    FROM public.prospect_cadences pc
    JOIN public.cadences c ON c.id = pc.cadence_id
   WHERE pc.id = p_prospect_cadence_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_inicio := COALESCE(v_inscricao.started_at, v_inscricao.enrolled_at, now());
  v_inicio := v_inicio AT TIME ZONE 'America/Sao_Paulo';

  v_eh_feriado := to_regclass('public.feriados') IS NOT NULL
    AND EXISTS (
      SELECT 1
        FROM public.feriados f
       WHERE f.data = (v_inicio AT TIME ZONE 'America/Sao_Paulo')::date
    );

  RETURN QUERY
  WITH passos AS (
    SELECT s.id,
           s.action_type,
           COALESCE(s.offset_hours, 0)            AS horas,
           COALESCE(s.day_number, 0)              AS dia,
           COALESCE(s.canal, s.action_type)       AS canal
      FROM public.cadence_steps s
     WHERE s.cadence_id = (SELECT cadence_id FROM public.prospect_cadences WHERE id = p_prospect_cadence_id)
       AND COALESCE(s.is_active, true)
  )
  SELECT p.id,
         p.canal,
         CASE
           -- o toque na hora zero respeita o horario em que o orcamento saiu
           WHEN p.horas <= 0 AND p.dia <= 0 THEN v_inicio
           WHEN v_eh_feriado THEN public.calcular_prazo_util(
                  (p.dia * 8 + p.horas)::double precision,
                  v_inicio + interval '1 day')
           ELSE public.calcular_prazo_util(
                  (p.dia * 8 + p.horas)::double precision,
                  v_inicio)
         END,
         (CASE
           WHEN p.horas <= 0 AND p.dia <= 0 THEN v_inicio
           WHEN v_eh_feriado THEN public.calcular_prazo_util(
                  (p.dia * 8 + p.horas)::double precision,
                  v_inicio + interval '1 day')
           ELSE public.calcular_prazo_util(
                  (p.dia * 8 + p.horas)::double precision,
                  v_inicio)
         END AT TIME ZONE 'America/Sao_Paulo')::date
    FROM passos p
   ORDER BY p.dia, p.horas, p.id;
END;
$function$;

REVOKE ALL ON FUNCTION public.cadencia_toques_agendados(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cadencia_toques_agendados(uuid) TO authenticated, service_role;

COMMIT;
