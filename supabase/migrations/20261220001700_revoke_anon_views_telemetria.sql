-- Reconciliacao retroativa (ledger sem SQL) — lote de telemetria de revoke anon
--
-- supabase_migrations.schema_migrations registra a versao 20261220001700
-- ("20261220001700_revoke_anon_views_telemetria") como aplicada em producao,
-- com a coluna 'statements' NULL — o SQL original nao existe mais e nao pode
-- ser recuperado. Mesmo pano de fundo dos lotes 191-198 (ver cabecalho de
-- 20261220000900_revoke_anon_lote_191.sql): correcao de F3911 (default ACL de
-- supabase_admin dando CRUD a anon em objetos preexistentes de public).
--
-- Apesar do nome do ledger dizer "views", a introspeccao em 2026-12-13
-- (information_schema.tables, filtro table_name ILIKE '%telemetr%') mostra
-- que os tres objetos de telemetria em public sao BASE TABLE, nao VIEW:
--   - public.query_telemetry
--   - public.race_overlay_telemetry
--   - public.salesperson_performance_telemetry
-- Registramos a discrepancia aqui em vez de forcar o nome do ledger sobre o
-- catalogo real (AGENTS.md: evidencia de catalogo vence nome herdado).
--
-- Diferente dos lotes 191-198, aqui information_schema.role_table_grants ja
-- NAO lista nenhum privilegio de anon nas tres tabelas hoje — ou seja, este
-- REVOKE e um no-op real e verificado agora, nao apenas "idempotente em
-- teoria". Mantido mesmo assim para que o estado fique explicito e reaplicavel
-- numa base nova/local, onde o default ACL de public ainda concederia CRUD a
-- anon nessas tabelas internas de telemetria (nao sao dados nem features
-- publicas — nao ha motivo para anon ter qualquer privilegio aqui).

REVOKE ALL PRIVILEGES ON TABLE public.query_telemetry FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.race_overlay_telemetry FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.salesperson_performance_telemetry FROM anon;
