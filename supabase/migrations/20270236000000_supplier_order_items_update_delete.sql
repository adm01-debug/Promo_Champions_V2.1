-- Completa o RLS de `supplier_order_items` com UPDATE e DELETE.
--
-- Causa: a tabela nasceu só com policy de SELECT e de INSERT
-- ("Admin/manager can view supplier_order_items" e "Admins and managers can insert
-- supplier_order_items", supabase/schema.sql:31003-31004). Sem policy de UPDATE e de
-- DELETE, o RLS nega ambas em silêncio (0 linhas afetadas, sem erro): item digitado com
-- quantidade ou preço errado não tinha como ser corrigido nem removido — nem por admin.
-- A tabela irmã `supplier_orders` já tem as quatro (schema.sql:31005-31008), então a
-- lacuna é só dos itens.
--
-- Contexto: até esta PR nenhuma tela gravava em supplier_order_items, então a lacuna não
-- aparecia. Com o cadastro de pedido de compra em /fornecedores
-- (src/components/fornecedores/SupplierOrdersCard.tsx) a correção de item passa a ser
-- caminho real.
--
-- Mesmo critério de papel das duas policies que já existem: is_admin_or_manager().
-- Os grants de tabela para `authenticated` já cobrem UPDATE e DELETE
-- (schema.sql:31988); quem filtra é a policy, não o grant.

CREATE POLICY "Admins and managers can update supplier_order_items"
  ON public.supplier_order_items
  AS PERMISSIVE FOR UPDATE TO public
  USING (is_admin_or_manager(auth.uid()))
  WITH CHECK (is_admin_or_manager(auth.uid()));

CREATE POLICY "Admins and managers can delete supplier_order_items"
  ON public.supplier_order_items
  AS PERMISSIVE FOR DELETE TO public
  USING (is_admin_or_manager(auth.uid()));
