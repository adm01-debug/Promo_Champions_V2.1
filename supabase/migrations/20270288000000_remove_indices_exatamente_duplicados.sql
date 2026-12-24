-- Etapa 085 (docs/qa/04-PLANO.md, achado A-52): remove índices exatamente
-- duplicados — mesma tabela, mesmas colunas, mesma ordem, mesmo predicado.
--
-- POR QUE ESTA MIGRATION EXISTE
-- O achado original (auditoria de 2026-11-22/23, snapshot de 2026-11-12)
-- contou 14 grupos duplicados sobre 889 índices. Reconfirmado agora contra
-- `supabase/schema.sql` (mantido fiel ao banco vivo pelo guard da etapa 037,
-- `scripts/db/check-schema-sql-fresh.mjs` — toda PR que toca migration
-- precisa também atualizar esse arquivo), ainda em 889 índices, restam
-- **12 grupos** duplicados, não 14: duas duplicatas do snapshot original já
-- não existem mais hoje (consolidadas por outras etapas em paralelo). Os 12
-- abaixo foram confirmados nesta sessão por comparação textual do `indexdef`
-- normalizado (tabela + USING + colunas/expressão + WHERE), sem acesso SQL
-- ao banco de produção nesta execução (PAT do Supabase inválido) — ver corpo
-- da PR para o método completo e a verificação local.
--
-- Em cada grupo mantém-se o nome mais descritivo e remove-se o(s) outro(s).
-- Confirmado antes de apagar que nenhum dos 12 índices removidos sustenta
-- UNIQUE/PK (nenhum é `UNIQUE INDEX`) nem é referenciado em outro lugar do
-- schema (`ADD CONSTRAINT ... USING INDEX`, exclusion constraint etc.) —
-- cada nome aparece só uma vez em `supabase/schema.sql`.
--
-- `DROP INDEX CONCURRENTLY` falha no gateway transacional (AGENTS.md §7) —
-- `DROP INDEX IF EXISTS` simples, idempotente.

DROP INDEX IF EXISTS public.idx_activities_deleted;            -- mantém idx_activities_deleted_at
DROP INDEX IF EXISTS public.idx_audit_created;                 -- mantém idx_audit_log_created_at
DROP INDEX IF EXISTS public.idx_audit_user;                    -- mantém idx_audit_log_user_id
DROP INDEX IF EXISTS public.idx_clients_created;               -- mantém idx_clients_created_at
DROP INDEX IF EXISTS public.idx_clients_deleted;                -- mantém idx_clients_deleted_at
DROP INDEX IF EXISTS public.idx_conv_analyses_analyzed_by;     -- mantém idx_conversation_analyses_analyzed_by
DROP INDEX IF EXISTS public.idx_error_logs_created;            -- mantém idx_error_logs_created_at
DROP INDEX IF EXISTS public.idx_products_deleted;               -- mantém idx_products_deleted_at
DROP INDEX IF EXISTS public.idx_saved_filters_user;            -- mantém idx_saved_filters_user_entity
DROP INDEX IF EXISTS public.idx_security_events_user;          -- mantém idx_security_events_user_created
DROP INDEX IF EXISTS public.idx_suppliers_deleted;              -- mantém idx_suppliers_deleted_at
DROP INDEX IF EXISTS public.idx_teams_deleted;                  -- mantém idx_teams_deleted_at
