-- Remove as duas policies PERMISSIVE `USING (true)` que anulam a RLS de
-- nps_surveys e commercial_approval_requests (CWE-284 / A-43 do plano de QA).
--
-- Regra do RLS no Postgres: toda policy PERMISSIVE aplicavel e combinada por
-- OR. Com uma `USING (true)` de SELECT TO authenticated na tabela, qualquer
-- usuario autenticado le score e comentario de NPS/CSAT e o pedido de
-- aprovacao comercial de terceiros (valores antigos/novos de meta, regra de
-- comissao) -- a policy restritiva ao lado nao filtra nada.
--
-- Estado medido: as duas policies JA NAO EXISTEM em producao hoje
-- (docs/estado/policies-snapshot.json traz apenas as restritivas:
--   nps_surveys -> nps_surveys_select_owner_or_manager (+ insert/update/delete
--                  owner_or_manager, delete/update_admin_manager)
--   commercial_approval_requests -> "Users can view their own approval requests",
--                  "Users can create approval requests",
--                  "Only admins and managers can update approval requests")
-- Foram removidas fora do fluxo de migrations, por isso o schema.md de
-- restauracao (supabase/schema.sql:29124 e :27555) AINDA as recria. Esta
-- migration fecha essa divergencia: sem ela, restaurar o banco pelo
-- schema.sql reintroduz a leitura cruzada de NPS e de aprovacao comercial.
--
-- Idempotente. Nao toca as policies restritivas -- nao ha regressao de acesso
-- legitimo (admin/manager continuam cobertos por elas).

DROP POLICY IF EXISTS "Authenticated users can view nps surveys" ON public.nps_surveys;
DROP POLICY IF EXISTS "Ver solicitações" ON public.commercial_approval_requests;
