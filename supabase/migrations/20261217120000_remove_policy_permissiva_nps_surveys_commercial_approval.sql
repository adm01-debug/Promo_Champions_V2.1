-- fix(security): remove policies permissivas de nps_surveys e commercial_approval_requests (CWE-284, A-43)
--
-- As duas tabelas têm, hoje, uma policy restritiva correta de SELECT e uma
-- segunda policy PERMISSIVE `USING (true)` que a anula por OR (regra do RLS
-- do Postgres: toda policy PERMISSIVE aplicável é combinada por OR):
--
--   - public.nps_surveys: "Authenticated users can view nps surveys"
--     FOR SELECT TO authenticated USING (true)                         [ANULA]
--     x nps_surveys_select_owner_or_manager
--     FOR SELECT TO authenticated
--     USING (salesperson_id = get_current_salesperson_id() OR is_admin_or_manager(auth.uid()))
--
--   - public.commercial_approval_requests: "Ver solicitações"
--     FOR SELECT TO authenticated USING (true)                         [ANULA]
--     x "Users can view their own approval requests"
--     FOR SELECT TO authenticated
--     USING (auth.uid() = requester_id OR is_admin_or_manager(auth.uid()))
--
-- Resultado: qualquer usuário autenticado lê NPS/CSAT e solicitações de
-- aprovação comercial de terceiros (score, comentário, valores antigos/novos
-- de meta, regra de pontuação ou comissão), não só os próprios ou os de quem
-- é admin/manager.
--
-- Mesmo padrão da correção de sales/activities em
-- 20261119700000_fix_rls_sales_activities_using_true.sql: DROPA só as
-- policies permissivas nomeadas abaixo. As policies restritivas
-- role-based (que já cobrem admin/manager, confirmado lendo
-- supabase/schema.sql antes desta migration) não são tocadas — não há
-- regressão de acesso legítimo. Idempotente.
DO $$ BEGIN
  DROP POLICY IF EXISTS "Authenticated users can view nps surveys" ON public.nps_surveys;
  DROP POLICY IF EXISTS "Ver solicitações" ON public.commercial_approval_requests;
END $$;

-- Garante que as policies restritivas role-based existem de fato após o drop,
-- para não deixar as tabelas sem SELECT (segurança defensiva).
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'nps_surveys'
      AND policyname = 'nps_surveys_select_owner_or_manager'
  ) THEN
    RAISE NOTICE 'Aviso: nps_surveys nao possui a policy nps_surveys_select_owner_or_manager. Verificar schema.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'commercial_approval_requests'
      AND policyname = 'Users can view their own approval requests'
  ) THEN
    RAISE NOTICE 'Aviso: commercial_approval_requests nao possui a policy "Users can view their own approval requests". Verificar schema.';
  END IF;
END $$;
