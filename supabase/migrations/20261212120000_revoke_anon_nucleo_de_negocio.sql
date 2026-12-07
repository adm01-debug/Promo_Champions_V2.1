-- Retira do papel anônimo (internet) o poder de escrever no núcleo de negócio.
--
-- Antes: sales, clients, client_portfolio, commissions, commission_bonus_awards,
-- salespeople, sales_goals e user_roles concediam SELECT, INSERT, UPDATE, DELETE,
-- REFERENCES, TRIGGER e MAINTAIN a `anon`. Quem tem a publishable key (que vai no
-- bundle do site, portanto é pública) podia tentar escrever; a única barreira era
-- a RLS. Uma policy errada no futuro vira escrita aberta na internet.
--
-- Depois: `anon` não tem nenhum privilégio nessas tabelas. A leitura anônima
-- também sai, e isso é intencional: nenhuma das quatro rotas públicas lê estas
-- tabelas — o relatório embutido passa por edge function com service_role e o
-- espectador da corrida lê race_spectator_view.
--
-- `authenticated` e `service_role` ficam intactos: sem os grants deles as policies
-- de usuário logado param de funcionar.

revoke all on table public.sales from anon;
revoke all on table public.clients from anon;
revoke all on table public.client_portfolio from anon;
revoke all on table public.commissions from anon;
revoke all on table public.commission_bonus_awards from anon;
revoke all on table public.salespeople from anon;
revoke all on table public.sales_goals from anon;
revoke all on table public.user_roles from anon;
