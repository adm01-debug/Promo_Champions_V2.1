-- RECONCILIAÇÃO RETROATIVA (ver AGENTS.md §7)
-- Esta mudança já está em produção desde 2026-12-20. A entrada no ledger
-- (supabase_migrations.schema_migrations, version='20261220000700',
-- name='20261220000700_rls_previsao_e_saude_por_dono_ou_gestor') existia
-- sem arquivo correspondente neste repo porque a coluna `statements` do
-- ledger está NULL para essa versão. Não foi possível recuperar o DDL
-- textual original; este arquivo documenta o estado ATUAL das policies via
-- introspecção direta do catálogo (pg_policies em 2026-12-13) e é
-- IDEMPOTENTE: cada policy é precedida de `DROP POLICY IF EXISTS` antes do
-- `CREATE POLICY`.
--
-- OBJETOS: 7 policies de RLS, em 6 tabelas de previsão (forecast) e saúde
-- (health) de negócio, todas restringindo SELECT (e, em deal_health_scores,
-- também INSERT) a "dono da linha (vendedor) OU gestor/admin" via
-- public.get_current_salesperson_id() / public.is_admin_or_manager(auth.uid()).
-- RLS já confirmado habilitado (relrowsecurity=true) nas 6 tabelas no
-- catálogo; este arquivo não altera isso, apenas garante as policies.
-- Nenhuma tabela é criada aqui — todas já existem em migrations anteriores.

-- forecast_snapshots: dono (owner_id) ou NULL (agregado) ou gestor/admin
DROP POLICY IF EXISTS "forecast_snapshots_select_owner_manager_or_aggregate" ON public.forecast_snapshots;
CREATE POLICY "forecast_snapshots_select_owner_manager_or_aggregate"
ON public.forecast_snapshots
FOR SELECT
TO authenticated
USING (
  owner_id IS NULL
  OR owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- forecast_accuracy: via snapshot (dono do snapshot ou NULL) ou gestor/admin
DROP POLICY IF EXISTS "forecast_accuracy_select_owner_manager_or_aggregate" ON public.forecast_accuracy;
CREATE POLICY "forecast_accuracy_select_owner_manager_or_aggregate"
ON public.forecast_accuracy
FOR SELECT
TO authenticated
USING (
  public.is_admin_or_manager(auth.uid())
  OR snapshot_id IN (
    SELECT fs.id
    FROM public.forecast_snapshots fs
    WHERE fs.owner_id IS NULL OR fs.owner_id = public.get_current_salesperson_id()
  )
);

-- forecast_confidence_scores: dono (owner_id) ou NULL (agregado) ou gestor/admin
DROP POLICY IF EXISTS "forecast_confidence_scores_select_owner_manager_or_aggregate" ON public.forecast_confidence_scores;
CREATE POLICY "forecast_confidence_scores_select_owner_manager_or_aggregate"
ON public.forecast_confidence_scores
FOR SELECT
TO authenticated
USING (
  owner_id IS NULL
  OR owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- quota_attainment_forecasts: dono (salesperson_id) ou gestor/admin
DROP POLICY IF EXISTS "Dono ou gestor veem forecasts de atingimento de meta" ON public.quota_attainment_forecasts;
CREATE POLICY "Dono ou gestor veem forecasts de atingimento de meta"
ON public.quota_attainment_forecasts
FOR SELECT
TO authenticated
USING (
  salesperson_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- deal_health_history: dono (owner_id) ou gestor/admin
DROP POLICY IF EXISTS "deal_health_history_select_owner_or_manager" ON public.deal_health_history;
CREATE POLICY "deal_health_history_select_owner_or_manager"
ON public.deal_health_history
FOR SELECT
TO authenticated
USING (
  owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

-- deal_health_scores: leitura via acesso à venda (dono da venda ou gestor/admin)
DROP POLICY IF EXISTS "View health via sale access" ON public.deal_health_scores;
CREATE POLICY "View health via sale access"
ON public.deal_health_scores
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.sales s
    WHERE s.id = deal_health_scores.sale_id
      AND (
        s.salesperson_id = public.get_current_salesperson_id()
        OR public.is_admin_or_manager(auth.uid())
      )
  )
);

-- deal_health_scores: inserção só para vendas acessíveis (dono da venda ou gestor/admin)
DROP POLICY IF EXISTS "Insert health scores for accessible sales" ON public.deal_health_scores;
CREATE POLICY "Insert health scores for accessible sales"
ON public.deal_health_scores
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_admin_or_manager(auth.uid())
  OR EXISTS (
    SELECT 1
    FROM public.sales s
    WHERE s.id = deal_health_scores.sale_id
      AND s.salesperson_id = public.get_current_salesperson_id()
  )
);
