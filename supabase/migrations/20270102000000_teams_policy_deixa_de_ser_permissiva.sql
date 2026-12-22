-- Achado da suite policy_permissiva_tabela_sensivel_assertions (FAIL 145.3):
-- `teams` e tabela sensivel (define quem e SDR/closer de cada time) e estava com
-- a policy de leitura permissiva USING (true), criada em 20260317224507 e nunca
-- corrigida. PERMISSIVE combina com OR, entao ela anulava as demais regras.
--
-- Unico consumidor da tabela e a tela Times (src/hooks/useTeams.ts), area de
-- configuracao gerencial. Leitura passa a exigir admin/manager; a escrita ja
-- esta coberta pelas policies com has_role.
DROP POLICY IF EXISTS "Authenticated users can read teams" ON public.teams;

CREATE POLICY "Admin e gestor leem os times"
  ON public.teams FOR SELECT
  TO authenticated
  USING (public.is_admin_or_manager(auth.uid()));

COMMENT ON POLICY "Admin e gestor leem os times" ON public.teams IS
  'FAIL 145.3: fecha a USING(true) que abria a tabela de times para qualquer autenticado.';