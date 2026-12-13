-- RECONCILIAÇÃO RETROATIVA (sem DDL novo em produção).
--
-- A mudança já está em produção: ledger supabase_migrations.schema_migrations
-- tem a linha version='20261219650000'
-- name='20261219650000_webhook_deliveries_reenvio', com `statements` NULL
-- (texto original da migration não ficou gravado). Este arquivo documenta o
-- estado atual via introspecção do catálogo (information_schema.columns,
-- pg_indexes, medidos em 2026-12-13), não foi possível recuperar o DDL
-- textual original.
--
-- OBJETO IDENTIFICADO: colunas de reenvio/retry em public.webhook_deliveries
-- (tabela criada em 20260416180740_8f30bfcc-c013-4df1-9dd9-4c7ed8b2621e.sql
-- só com id/webhook_id/event_type/payload/response_status/response_body/
-- error_message/attempts/success/duration_ms/created_at — sem nenhuma coluna
-- de retry). As 3 colunas abaixo e o índice parcial
-- idx_webhook_deliveries_reenvio_pendente (nome confirmado via pg_indexes,
-- bate literalmente com "reenvio") não existem em nenhum outro arquivo do
-- repo — são a adição desta migration.
ALTER TABLE public.webhook_deliveries
  ADD COLUMN IF NOT EXISTS next_retry_at timestamptz,
  ADD COLUMN IF NOT EXISTS retry_exhausted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_retry_at timestamptz;

-- Índice parcial usado pelo job que varre entregas pendentes de reenvio
-- (confirmado via pg_indexes: WHERE success = false AND retry_exhausted =
-- false AND next_retry_at IS NOT NULL).
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_reenvio_pendente
  ON public.webhook_deliveries (next_retry_at)
  WHERE (success = false AND retry_exhausted = false AND next_retry_at IS NOT NULL);
