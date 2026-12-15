-- Reeexame do coordenador (mural 15/12 00:55) — ultimos dois bloqueios de exclusao:
--   1. a guarda de DELETE da cadencia nao pode ter porta (GUC): quem apaga nao pode
--      escapar da regra por configuracao de sessao;
--   2. nenhuma FK que guarda trabalho de cadencia pode cair em cascata: excluir um
--      passo nao pode apagar as execucoes dele (regra do dono 14/12: guardar tudo).
BEGIN;

CREATE OR REPLACE FUNCTION public.recusar_exclusao_cadencia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  RAISE EXCEPTION 'cadencia_nao_se_exclui_arquive'
    USING HINT = 'Use public.arquivar_cadencia(id, motivo): a cadência sai de uso e o histórico é preservado.';
END;
$$;

ALTER TABLE ONLY public.cadence_advanced_stats DROP CONSTRAINT IF EXISTS cadence_advanced_stats_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_advanced_stats ADD CONSTRAINT cadence_advanced_stats_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_enrollment_rules DROP CONSTRAINT IF EXISTS cadence_enrollment_rules_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_enrollment_rules ADD CONSTRAINT cadence_enrollment_rules_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_funnel_rules DROP CONSTRAINT IF EXISTS cadence_funnel_rules_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_funnel_rules ADD CONSTRAINT cadence_funnel_rules_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_steps DROP CONSTRAINT IF EXISTS cadence_steps_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_steps ADD CONSTRAINT cadence_steps_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_tasks DROP CONSTRAINT IF EXISTS cadence_tasks_cadence_step_id_fkey;
ALTER TABLE ONLY public.cadence_tasks ADD CONSTRAINT cadence_tasks_cadence_step_id_fkey
  FOREIGN KEY (cadence_step_id) REFERENCES public.cadence_steps(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_tasks DROP CONSTRAINT IF EXISTS cadence_tasks_prospect_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_tasks ADD CONSTRAINT cadence_tasks_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.prospect_cadences DROP CONSTRAINT IF EXISTS prospect_cadences_cadence_id_fkey;
ALTER TABLE ONLY public.prospect_cadences ADD CONSTRAINT prospect_cadences_cadence_id_fkey
  FOREIGN KEY (cadence_id) REFERENCES public.cadences(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.cadence_ab_assignments DROP CONSTRAINT IF EXISTS cadence_ab_assignments_prospect_cadence_id_fkey;
ALTER TABLE ONLY public.cadence_ab_assignments ADD CONSTRAINT cadence_ab_assignments_prospect_cadence_id_fkey
  FOREIGN KEY (prospect_cadence_id) REFERENCES public.prospect_cadences(id) ON DELETE RESTRICT;

COMMIT;
