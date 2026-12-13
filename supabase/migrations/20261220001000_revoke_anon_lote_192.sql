-- Revoga o grant anonimo das tabelas do lote 192 — cadencias e sequencias.
--
-- As 17 tabelas nasceram com o grant default do Supabase para anon
-- (SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, MAINTAIN). Conferido em
-- producao com a chave publicavel antes deste arquivo: respondem 200 em
-- /rest/v1/<tabela> para anon, ou seja, hoje o unico filtro e a RLS.
--
-- Defesa em profundidade, como em 20261117060000_revoke_grants_tabelas_webhook:
-- papel que nao precisa de nada nao deve ter nada. Nenhuma rota sem sessao usa
-- anon para ler dados: /auth e /reset-password falam so com o GoTrue;
-- /embed/report/:token exige login (o EXECUTE de get_embedded_report_by_token e
-- so de authenticated/service_role) e /race-arena/spectator exige sessao --
-- src/pages/RaceSpectator.tsx:64 poe a tela em 'no-access' sem sessao. As views
-- race_spectator_view e race_leaderboard_view sao security_invoker, logo tambem
-- rodam como authenticated.
--
-- authenticated e service_role NAO sao tocados: sem o grant de authenticated as
-- policies de usuario logado deixam de ser exercidas.
--
-- error_logs fica de fora de proposito: tem INSERT anonimo escopado
-- (policy "anon can insert error logs").
--
-- Reverter (por tabela): GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.<t> TO anon;
--
REVOKE ALL ON TABLE public.cadence_ab_assignments FROM anon;
REVOKE ALL ON TABLE public.cadence_ab_tests FROM anon;
REVOKE ALL ON TABLE public.cadence_advanced_stats FROM anon;
REVOKE ALL ON TABLE public.cadence_alert_templates FROM anon;
REVOKE ALL ON TABLE public.cadence_enrollment_rules FROM anon;
REVOKE ALL ON TABLE public.cadence_funnel_rules FROM anon;
REVOKE ALL ON TABLE public.cadence_outcome_rules FROM anon;
REVOKE ALL ON TABLE public.cadence_steps FROM anon;
REVOKE ALL ON TABLE public.cadence_tasks FROM anon;
REVOKE ALL ON TABLE public.cadences FROM anon;
REVOKE ALL ON TABLE public.scheduled_sends FROM anon;
REVOKE ALL ON TABLE public.sequence_enrollments FROM anon;
REVOKE ALL ON TABLE public.sequence_step_assignments FROM anon;
REVOKE ALL ON TABLE public.sequence_step_executions FROM anon;
REVOKE ALL ON TABLE public.sequence_step_variants FROM anon;
REVOKE ALL ON TABLE public.sequence_steps FROM anon;
REVOKE ALL ON TABLE public.sequences FROM anon;

-- Prova de que nao sobrou nada (0 linhas = todas revogadas):
-- SELECT tablename FROM pg_tables t WHERE schemaname='public'
--   AND EXISTS (SELECT 1 FROM information_schema.role_table_grants g
--               WHERE g.table_schema='public' AND g.table_name=t.tablename
--                 AND g.grantee='anon');
