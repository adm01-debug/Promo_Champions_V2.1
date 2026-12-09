-- Preço, estoque, experimentos, cadência e uso de produto: caminho de escrita sob RLS.
--
-- CAUSA (lida nos catálogos, não suposta)
-- Dez tabelas/funções nasceram sem uso no front. Cada uma tem só policy de leitura
-- (ou policy "ALL" restrita a admin/gestor), embora os grants de `authenticated`
-- já incluam INSERT/UPDATE/DELETE: quem decide é a RLS, e hoje ela nega a escrita
-- que as telas novas precisam. Esta migration abre exatamente essa escrita, no
-- menor papel que a regra de negócio exige. Não altera dado existente.
--
-- (1) pricing_rules / price_protection_rules (tela /admin/regras-de-preco)
--     - INSERT/UPDATE/DELETE só para admin/gestor (is_admin_or_manager); leitura segue
--       aberta a authenticated, porque o orçamento do vendedor precisa LER as regras.
--     - updated_at + trigger (convenção do repo; as tabelas não tinham).
--     - CHECKs NOT VALID (valem só para linhas novas, nada é reescrito nem falha por dado antigo).
--
-- (2) product_stock_log (histórico no cadastro do produto)
--     - INSERT só para admin/gestor, o mesmo critério de stock_movements e de products.
--       O log é imutável: não há policy de UPDATE/DELETE.
--     - Trigger SECURITY INVOKER soma change_amount em products.stock_quantity, para o
--       saldo exibido no catálogo nunca divergir do log. Roda com o papel de quem lança
--       (admin/gestor), que já tem UPDATE em products.
--
-- (3) cadence_ab_assignments + public.assign_cadence_variant (inscrição em cadência)
--     - private.assign_cadence_variant NÃO é chamável pelo app: o schema private não é
--       exposto pelo PostgREST e `authenticated` não tem USAGE nele
--       (20260619144542_a653d2f5-450c-42f6-9c81-6ec8f008b20a.sql:13-14). Padrão do repo
--       para isso: wrapper em public (20261013121000_wrappers_private_sequence_rpcs.sql).
--       O wrapper é SECURITY DEFINER (um INVOKER falharia com permission denied no schema
--       private), só LÊ contagens e devolve 'a' ou 'b'; exige usuário autenticado.
--     - Vendedor que inscreve o prospect precisa gravar a atribuição, mas a única policy de
--       escrita é "ALL" para admin/gestor. Nova policy de INSERT: só para a própria
--       inscrição (prospect_cadences.salesperson_id = vendedor logado), só em teste
--       'running' e só se a variante bate com a cadência da inscrição (a/b = variant_a_id/b_id).
--
-- (4) experiment_assignments (framework de experimentos)
--     - Usuário grava a PRÓPRIA atribuição (user_id = auth.uid()), apenas em experimento
--       ativo e com variante do mesmo experimento. A escolha da variante é determinística no
--       cliente (src/lib/experiments/atribuicao.ts); o banco garante integridade, não o sorteio.
--
-- (5) product_usage_events (adoção por conta no CS 360)
--     - A policy de INSERT existente (cs_pue_insert) só aceita admin/gestor. Nova policy
--       permite ao dono da conta (accounts.owner_id = vendedor logado) registrar evento
--       da PRÓPRIA conta. Leitura não muda.
--
-- Funções novas: sem CREATE INDEX CONCURRENTLY; nenhum dado apagado.

-- ---------------------------------------------------------------------------
-- (1) Regras de preço
-- ---------------------------------------------------------------------------
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_protection_rules ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.pricing_rules
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.price_protection_rules
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_pricing_rules_updated_at ON public.pricing_rules;
CREATE TRIGGER trg_pricing_rules_updated_at
  BEFORE UPDATE ON public.pricing_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_price_protection_rules_updated_at ON public.price_protection_rules;
CREATE TRIGGER trg_price_protection_rules_updated_at
  BEFORE UPDATE ON public.price_protection_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pricing_rules_desconto_0_100_chk') THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_desconto_0_100_chk
      CHECK (discount_percentage IS NULL OR (discount_percentage >= 0 AND discount_percentage <= 100))
      NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pricing_rules_min_quantity_positiva_chk') THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_min_quantity_positiva_chk
      CHECK (min_quantity IS NULL OR min_quantity > 0)
      NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'price_protection_rules_margem_0_100_chk') THEN
    ALTER TABLE public.price_protection_rules
      ADD CONSTRAINT price_protection_rules_margem_0_100_chk
      CHECK (min_margin_pct IS NULL OR (min_margin_pct >= 0 AND min_margin_pct < 100))
      NOT VALID;
  END IF;
END $$;

DROP POLICY IF EXISTS "pricing_rules_admin_insert" ON public.pricing_rules;
CREATE POLICY "pricing_rules_admin_insert" ON public.pricing_rules
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "pricing_rules_admin_update" ON public.pricing_rules;
CREATE POLICY "pricing_rules_admin_update" ON public.pricing_rules
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "pricing_rules_admin_delete" ON public.pricing_rules;
CREATE POLICY "pricing_rules_admin_delete" ON public.pricing_rules
  FOR DELETE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "price_protection_rules_admin_insert" ON public.price_protection_rules;
CREATE POLICY "price_protection_rules_admin_insert" ON public.price_protection_rules
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "price_protection_rules_admin_update" ON public.price_protection_rules;
CREATE POLICY "price_protection_rules_admin_update" ON public.price_protection_rules
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "price_protection_rules_admin_delete" ON public.price_protection_rules;
CREATE POLICY "price_protection_rules_admin_delete" ON public.price_protection_rules
  FOR DELETE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

-- ---------------------------------------------------------------------------
-- (2) Histórico de estoque
-- ---------------------------------------------------------------------------
ALTER TABLE public.product_stock_log ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'product_stock_log_change_amount_nao_zero_chk') THEN
    ALTER TABLE public.product_stock_log
      ADD CONSTRAINT product_stock_log_change_amount_nao_zero_chk
      CHECK (change_amount <> 0)
      NOT VALID;
  END IF;
END $$;

DROP POLICY IF EXISTS "product_stock_log_admin_insert" ON public.product_stock_log;
CREATE POLICY "product_stock_log_admin_insert" ON public.product_stock_log
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

-- Mantém products.stock_quantity igual ao log: cada lançamento soma o delta ao saldo
-- (nunca abaixo de zero). INVOKER: roda com a RLS de quem lança.
CREATE OR REPLACE FUNCTION public.sync_product_stock_from_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.product_id IS NOT NULL THEN
    UPDATE public.products
       SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) + NEW.change_amount)
     WHERE id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_stock_log_sync_stock ON public.product_stock_log;
CREATE TRIGGER trg_product_stock_log_sync_stock
  AFTER INSERT ON public.product_stock_log
  FOR EACH ROW EXECUTE FUNCTION public.sync_product_stock_from_log();

-- ---------------------------------------------------------------------------
-- (3) Variante de cadência A/B
-- ---------------------------------------------------------------------------
-- Wrapper público de private.assign_cadence_variant (read-only: só conta atribuições).
CREATE OR REPLACE FUNCTION public.assign_cadence_variant(_ab_test_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'autenticação obrigatória' USING ERRCODE = '42501';
  END IF;
  RETURN private.assign_cadence_variant(_ab_test_id);
END;
$$;

REVOKE ALL ON FUNCTION public.assign_cadence_variant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_cadence_variant(uuid) TO authenticated, service_role;

ALTER TABLE public.cadence_ab_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cadence_ab_assignments_owner_insert" ON public.cadence_ab_assignments;
CREATE POLICY "cadence_ab_assignments_owner_insert" ON public.cadence_ab_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
        FROM public.prospect_cadences pc
        JOIN public.cadence_ab_tests t ON t.id = cadence_ab_assignments.ab_test_id
       WHERE pc.id = cadence_ab_assignments.prospect_cadence_id
         AND pc.salesperson_id = public.get_current_salesperson_id()
         AND t.status = 'running'
         AND (
           (cadence_ab_assignments.variant = 'a' AND pc.cadence_id = t.variant_a_id)
           OR (cadence_ab_assignments.variant = 'b' AND pc.cadence_id = t.variant_b_id)
         )
    )
  );

-- ---------------------------------------------------------------------------
-- (4) Atribuição de experimento pelo próprio usuário
-- ---------------------------------------------------------------------------
ALTER TABLE public.experiment_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "experiment_assignments_self_insert" ON public.experiment_assignments;
CREATE POLICY "experiment_assignments_self_insert" ON public.experiment_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.experiments e
        JOIN public.experiment_variants v ON v.experiment_id = e.id
       WHERE e.id = experiment_assignments.experiment_id
         AND v.id = experiment_assignments.variant_id
         AND COALESCE(e.is_active, false)
    )
  );

-- ---------------------------------------------------------------------------
-- (5) Eventos de uso de produto pelo dono da conta
-- ---------------------------------------------------------------------------
ALTER TABLE public.product_usage_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cs_pue_insert_owner" ON public.product_usage_events;
CREATE POLICY "cs_pue_insert_owner" ON public.product_usage_events
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
        FROM public.accounts a
       WHERE a.id = product_usage_events.account_id
         AND a.owner_id = public.get_current_salesperson_id()
    )
  );
