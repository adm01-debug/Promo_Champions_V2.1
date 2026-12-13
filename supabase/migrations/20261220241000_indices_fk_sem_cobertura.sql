-- FKs sem índice nas colunas de origem: toda operação que apaga ou atualiza
-- a linha referenciada (ab_tests.decided_by -> salespeople.id,
-- quote_conversion_audit.order_id -> orders.id) força full scan na tabela
-- dependente para checar a integridade referencial, com risco de lock
-- escalation em tabelas maiores. Confirmado via pg_constraint + pg_index
-- (nenhum índice cobre essas colunas).
CREATE INDEX IF NOT EXISTS idx_ab_tests_decided_by
  ON public.ab_tests (decided_by);

CREATE INDEX IF NOT EXISTS idx_quote_conversion_audit_order_id
  ON public.quote_conversion_audit (order_id);
