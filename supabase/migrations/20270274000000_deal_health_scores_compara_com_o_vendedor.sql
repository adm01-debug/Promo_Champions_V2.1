-- Etapa 020 (continuação): `deal_health_scores.owner_id` guarda o id do
-- VENDEDOR (public.salespeople.id), não o do auth. A policy de leitura por dono
-- comparava com auth.uid() e por isso nunca casava: medido em produção em
-- 2026-12-24, 900 de 900 linhas casam com salespeople.id e 0 casam com
-- auth.users.id. O vendedor só enxergava a própria saúde de negócio enquanto
-- a policy `View health via sale access` (que liga por sale_id) estivesse
-- presente — este predicado fecha o caso por dono direto também.
--
-- Mesmo predicado das demais tabelas da etapa 020:
--   dono do registro OR public.is_admin_or_manager(auth.uid())
-- As policies de admin/manager já existem em outras três: aqui só troca a
-- policy quebrada, recriada de forma idempotente.

BEGIN;

DROP POLICY IF EXISTS "Users see own deal health" ON public.deal_health_scores;

CREATE POLICY "Users see own deal health"
ON public.deal_health_scores FOR SELECT TO authenticated
USING (
  owner_id = public.get_current_salesperson_id()
  OR public.is_admin_or_manager(auth.uid())
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy p
    JOIN pg_class c ON c.oid = p.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'deal_health_scores'
      AND p.polname = 'Users see own deal health'
      AND pg_get_expr(p.polqual, p.polrelid) LIKE '%get_current_salesperson_id%'
  ) THEN
    RAISE EXCEPTION 'a policy "Users see own deal health" nao ficou com o predicado por vendedor';
  END IF;
END $$;

COMMIT;
