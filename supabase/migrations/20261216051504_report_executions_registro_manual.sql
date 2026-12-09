-- Historico de execucoes de relatorio (report_executions): permite registrar a execucao feita na tela.
--
-- CAUSA (lida no schema, 2026-12-09)
--   report_executions so tem SELECT para o dono do relatorio / admin / gestor. Nenhum escritor
--   existe (o runner agendado grava em scheduled_report_runs), entao o historico fica sempre vazio.
--
-- CONSERTO
--   Policy de INSERT para authenticated, com o mesmo criterio de leitura: dono do relatorio ou
--   admin/gestor. A tela "Executar agora" grava a execucao (status, linhas, duracao) e o
--   agendamento (report_schedules) ja tem policy ALL propria para atualizar last_run_at/next_run_at.
--   Nao ha UPDATE/DELETE: historico e append-only.
-- Idempotente.

ALTER TABLE public.report_executions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS report_owner_insert ON public.report_executions;
CREATE POLICY report_owner_insert ON public.report_executions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.custom_reports r
      WHERE r.id = report_executions.report_id
        AND (r.owner_id = auth.uid() OR public.is_admin_or_manager(auth.uid()))
    )
  );
