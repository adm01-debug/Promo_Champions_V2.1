-- products / suppliers / teams: soft-delete volta a funcionar e passa a usar o audit canônico.
--
-- Causa (snapshot do banco oficial, branch `contexto`, 2026-12-06):
--   public.log_soft_delete() (AFTER UPDATE, SECURITY INVOKER) ainda está ligada em
--   public.products.audit_soft_delete_products, public.suppliers.audit_soft_delete_suppliers e
--   public.teams.audit_soft_delete_teams. A função faz
--     INSERT INTO audit_log (table_name, record_id, action, user_id, changes, reason)
--   e falha por três motivos independentes:
--     1) audit_log não tem as colunas `changes` nem `reason`;
--     2) action 'SOFT_DELETE' viola o CHECK audit_log_action_check;
--     3) audit_log só tem policy de SELECT e a função é SECURITY INVOKER → o INSERT
--        bateria em RLS mesmo se as colunas existissem.
--   Resultado: qualquer UPDATE que preencha deleted_at nessas três tabelas aborta. Chamadores
--   afetados: src/hooks/useProducts.ts:204, src/hooks/useTeams.ts:196 e
--   src/hooks/suppliers/useSupplierMutations.ts:68 (excluir produto, time e fornecedor).
--
-- Efeito: saem os três triggers quebrados e entra o trigger canônico audit_business_changes →
-- public.audit_log_row_change() (SECURITY DEFINER, grava em public.audit_logs), igual ao que
-- activities ganhou em 20261112140100 e ao que já existe em clients, sales, orders, quotes,
-- commissions, activities, client_portfolio, user_roles, webhooks e
-- winloss_webhook_subscriptions. O histórico do soft-delete passa a ser registrado de verdade
-- (old_data/new_data mostram deleted_at, deleted_by e delete_reason).
--
-- log_soft_delete() fica órfã depois disso (nenhum outro trigger a usa) e tem EXECUTE para
-- PUBLIC/anon/authenticated: é removida, mas só se nenhum trigger ainda depender dela.
-- Idempotente.

DROP TRIGGER IF EXISTS audit_soft_delete_products ON public.products;
DROP TRIGGER IF EXISTS audit_soft_delete_suppliers ON public.suppliers;
DROP TRIGGER IF EXISTS audit_soft_delete_teams ON public.teams;

DROP TRIGGER IF EXISTS audit_business_changes ON public.products;
CREATE TRIGGER audit_business_changes
  AFTER UPDATE OR DELETE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();

DROP TRIGGER IF EXISTS audit_business_changes ON public.suppliers;
CREATE TRIGGER audit_business_changes
  AFTER UPDATE OR DELETE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();

DROP TRIGGER IF EXISTS audit_business_changes ON public.teams;
CREATE TRIGGER audit_business_changes
  AFTER UPDATE OR DELETE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_row_change();

DO $$
BEGIN
  IF to_regprocedure('public.log_soft_delete()') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
         FROM pg_trigger t
        WHERE t.tgfoid = to_regprocedure('public.log_soft_delete()')::oid
          AND NOT t.tgisinternal
     )
  THEN
    DROP FUNCTION public.log_soft_delete();
  END IF;
END;
$$;
