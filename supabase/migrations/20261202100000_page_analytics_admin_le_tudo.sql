-- page_analytics: admin passa a ler o uso de todos, não só o próprio.
--
-- POR QUE
--
-- A rota `/usage-analytics` é `<Admin>` (src/routes/AppRoutes.tsx:1066-1070) e
-- existe para o administrador ver o uso do sistema pela equipe. Mas a tabela
-- tinha só três policies, todas "own row":
--
--   "Users can view own analytics"   SELECT  salesperson_id = o meu
--   "Users can insert own analytics" INSERT
--   "Users can update own analytics" UPDATE  salesperson_id = o meu
--
-- Ou seja: o admin abria a tela de uso da equipe e via apenas os próprios
-- acessos, sem nenhum aviso de que o resto estava sendo filtrado. Número
-- parcial apresentado como total é pior que tela vazia.
--
-- Esta migration adiciona SELECT para admin, no mesmo padrão que `audit_logs`
-- já usa ("Admins can view audit logs" → `has_role(auth.uid(), 'admin')`).
-- Gestor continua de fora: a rota é de admin, e abrir dado de uso individual
-- de cada vendedor é decisão de privacidade, não de código.
--
-- Nada é removido: as três policies existentes continuam valendo, então cada
-- pessoa continua vendo e gravando o próprio uso.
--
-- Verificação depois de aplicar:
--   SELECT policyname, cmd, qual FROM pg_policies
--    WHERE schemaname='public' AND tablename='page_analytics' ORDER BY policyname;

CREATE POLICY "Admins can view all analytics"
  ON public.page_analytics
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMENT ON TABLE public.page_analytics IS
  'Uso do sistema por vendedor. Cada pessoa lê e grava o próprio uso; admin lê tudo (policy "Admins can view all analytics", 20261202100000), porque /usage-analytics é rota de admin e mostrava só os próprios acessos.';
