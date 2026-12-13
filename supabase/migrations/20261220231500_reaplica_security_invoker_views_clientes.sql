-- Etapa: reaplica security_invoker=true em 4 views que regrediram.
--
-- POR QUE ESTA MIGRATION EXISTE
-- A migration 20260831130000_harden_public_access_and_privileged_rpcs.sql
-- (ja aplicada - presente no ledger) setou `security_invoker = true` em 9
-- views internas, para que cada uma rode com o privilegio de quem consulta
-- (RLS da tabela de base aplicado normalmente) em vez do dono da view
-- (postgres, que ignora RLS por padrao).
--
-- Auditoria ao vivo no banco oficial (usyxfpqlsspldubptrdl) mostra que 4
-- dessas 9 views estao HOJE sem a opcao (reloptions nulo):
-- public.clients_active, public.v_active_clients, public.v_active_products,
-- public.v_deleted_clients. As outras 5 (activities_active, tasks_active,
-- v_active_activities, v_active_suppliers, v_active_teams) continuam
-- corretas. Nenhuma migration commitada depois de 20260831130000 recria
-- essas 4 views (CREATE OR REPLACE VIEW/DROP VIEW) - a regressao veio de
-- DDL rodado fora do pipeline de migrations (o mesmo risco que
-- docs/agentes/banco-e-mcp.md descreve para o incidente de 2026-12-02).
--
-- IMPACTO REAL: public.clients e protegida por RLS "Users can read assigned
-- clients" (so clientes do proprio client_portfolio, ou admin/manager). Sem
-- security_invoker, QUALQUER usuario autenticado que consultasse
-- public.v_active_clients ou public.clients_active via SQL direto via
-- a API REST do PostgREST veria TODOS os clientes ativos, nao so os seus -
-- bypass do isolamento por carteira. v_active_products nao muda
-- comportamento (a policy de products ja e `USING (true)` para
-- authenticated). v_deleted_clients so tem grant para service_role, sem
-- authenticated/anon - risco zero, corrigido por consistencia com as
-- demais 8 views do mesmo lote.
--
-- Nenhum codigo em src/ ou supabase/functions/ consome essas 4 views
-- (confirmado por grep; so aparecem em supabase/schema.sql,
-- src/integrations/supabase/types.ts gerado e no teste de contrato
-- estatico supabase/functions/_shared/canonical-hardening_contract_test.ts,
-- que verifica o TEXTO das migrations, nao o estado do banco - por isso a
-- regressao nunca foi pega em CI). Reaplicar e seguro: zero mudanca de
-- comportamento para quem ja usa as tabelas base diretamente.
--
-- IDEMPOTENTE: ALTER VIEW ... SET (security_invoker = true) nao falha se
-- ja estiver setado.

ALTER VIEW public.clients_active SET (security_invoker = true);
ALTER VIEW public.v_active_clients SET (security_invoker = true);
ALTER VIEW public.v_active_products SET (security_invoker = true);
ALTER VIEW public.v_deleted_clients SET (security_invoker = true);
