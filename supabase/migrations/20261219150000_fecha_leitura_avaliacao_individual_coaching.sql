-- Etapa 022 (docs/qa/04-PLANO.md, achado A-43) — fecha a leitura irrestrita
-- de avaliacao de desempenho individual (coaching).
--
-- CAUSA
-- No Postgres, policies PERMISSIVE se combinam com OR: basta uma
-- USING (true) para a tabela inteira ficar visivel, mesmo que exista outra
-- policy restritiva por dono/gestor. Hoje (mesma causa raiz da Etapa 018):
--   call_coaching_scorecards           ccs_read_authenticated          USING (true)
--   call_conversation_metrics          ccm_select_authenticated        USING (true)
--   coaching_opportunities             coaching_opp_read_authenticated USING (true)
--   salesperson_coaching_aggregates    sca_read_authenticated          USING (true)
--   skill_assessments                  "Authenticated read skill_assessments" USING (true)
-- Qualquer vendedor logado le scorecard de ligacao, metricas de conversa,
-- oportunidade de coaching, agregado e avaliacao de skill de qualquer colega.
-- E dado pessoal de desempenho — o grupo mais sensivel do ponto de vista de
-- pessoas (A-43).
--
-- CONSERTO
-- Troca as cinco policies amplas por uma por tabela: dono
-- (salesperson_id = get_current_salesperson_id()) ou admin/gestor
-- (is_admin_or_manager), igual ao padrao ja usado nas Etapas 019/021 deste
-- plano. call_conversation_metrics nao tem salesperson_id proprio — so
-- recording_id (FK para call_recordings) — entao a policy junta por EXISTS
-- contra a gravacao dona. is_admin_or_manager nao distingue time (gestor ve
-- tudo, nao so o proprio time); fica registrado para o dono decidir — ver
-- corpo da PR.
--
-- Policies de escrita (INSERT/UPDATE/DELETE, ja restritas a admin/gestor)
-- ficam inalteradas. Grants (anon/authenticated) nao mudam: fora de escopo
-- desta etapa (ver achado A-25..A-28 e etapas correspondentes).
--
-- EFEITO CONHECIDO E ACEITO (ver campo "Risco e como reverter" da Etapa 022):
-- CoachingLeaderboardPanel (src/hooks/conversational/useCoachingScorecard.ts,
-- useCoachingLeaderboard) le salesperson_coaching_aggregates direto da
-- tabela para montar "top performers" / "precisam de coaching" com nomes de
-- qualquer vendedor. Com esta policy, um vendedor comum passa a ver so a
-- propria linha (ou nenhuma) nesse painel — o comparativo de equipe
-- desaparece para quem nao e admin/gestor. Isso E o proposito desta etapa
-- (avaliacao de um vendedor nao deve ser legivel por outro); o plano aceita
-- esse efeito ("telas de coaching comparativo podem perder o comparativo;
-- reverter por migration") e nao pede, nesta etapa, uma RPC agregada nova —
-- isso fica para quem decidir manter o comparativo (ver corpo da PR).
--
-- VERIFICACAO (local, nao em producao — sem acesso MCP ao Supabase de
-- producao nesta sessao; ver corpo da PR): Postgres 16 descartavel com o
-- pedaco relevante de supabase/schema.sql replicado (public.salespeople,
-- public.user_roles, public.call_recordings, public.get_current_salesperson_id,
-- public.is_admin_or_manager, as cinco tabelas desta etapa) mais esta
-- migration, dentro de BEGIN/ROLLBACK:
--   vendedor A (dono de parte das linhas) -> SELECT count(*) das linhas de
--     OUTRO vendedor nas cinco tabelas => 0
--   gestor -> SELECT count(*) total nas cinco tabelas => preservado
-- A aplicacao real depende do merge + auto-apply-migrations.yml.
--
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY.

-- ---- public.call_coaching_scorecards ----

DROP POLICY IF EXISTS ccs_read_authenticated ON public.call_coaching_scorecards;
DROP POLICY IF EXISTS "Dono ou gestor veem scorecard de coaching da ligacao" ON public.call_coaching_scorecards;

CREATE POLICY "Dono ou gestor veem scorecard de coaching da ligacao" ON public.call_coaching_scorecards
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.call_conversation_metrics ----
-- Sem salesperson_id proprio: dono = dono da gravacao referenciada.

DROP POLICY IF EXISTS ccm_select_authenticated ON public.call_conversation_metrics;
DROP POLICY IF EXISTS "Dono ou gestor veem metricas de conversa da ligacao" ON public.call_conversation_metrics;

CREATE POLICY "Dono ou gestor veem metricas de conversa da ligacao" ON public.call_conversation_metrics
  FOR SELECT TO authenticated
  USING (
    public.is_admin_or_manager(auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.call_recordings cr
      WHERE cr.id = call_conversation_metrics.recording_id
        AND cr.salesperson_id = public.get_current_salesperson_id()
    )
  );

-- ---- public.coaching_opportunities ----

DROP POLICY IF EXISTS coaching_opp_read_authenticated ON public.coaching_opportunities;
DROP POLICY IF EXISTS "Dono ou gestor veem oportunidades de coaching" ON public.coaching_opportunities;

CREATE POLICY "Dono ou gestor veem oportunidades de coaching" ON public.coaching_opportunities
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.salesperson_coaching_aggregates ----

DROP POLICY IF EXISTS sca_read_authenticated ON public.salesperson_coaching_aggregates;
DROP POLICY IF EXISTS "Dono ou gestor veem agregado de coaching" ON public.salesperson_coaching_aggregates;

CREATE POLICY "Dono ou gestor veem agregado de coaching" ON public.salesperson_coaching_aggregates
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );

-- ---- public.skill_assessments ----

DROP POLICY IF EXISTS "Authenticated read skill_assessments" ON public.skill_assessments;
DROP POLICY IF EXISTS "Dono ou gestor veem avaliacao de skill" ON public.skill_assessments;

CREATE POLICY "Dono ou gestor veem avaliacao de skill" ON public.skill_assessments
  FOR SELECT TO authenticated
  USING (
    salesperson_id = public.get_current_salesperson_id()
    OR public.is_admin_or_manager(auth.uid())
  );
