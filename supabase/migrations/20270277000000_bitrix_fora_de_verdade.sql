-- types-drift: pre-migration
-- Bitrix24 sai do ecossistema de dados: remove o que sobrou de estrutura.
-- Retoma o trabalho da branch copilot/chore-bitrix-fora-de-verdade-241223-0100
-- (commit a9cbd3e4b), que ficou sem PR. Duas coisas mudaram desde entao e o
-- texto original teria falhado:
--   1. a versao 20270273000000 ja esta ocupada por
--      20270273000000_comissao_regra_da_taxa_cadastrada.sql (branch da PR #1766);
--   2. a 20261230160000_auditoria_guardada_para_sempre.sql preserva
--      bitrix24_sync_logs DENTRO de public.purge_old_telemetry. Sem reescrever
--      a funcao, o DROP TABLE levaria a funcao junto e a limpeza de telemetria
--      pararia de rodar para todas as outras tabelas.
--
-- Medido em producao (24/12/2026):
--   public.bitrix24_sync_logs .................. 836 linhas, TODAS de erro
--     ("invalid_grant": o refresh token do portal morreu quando o app foi
--      removido do Bitrix; nenhuma sincronizacao bem-sucedida desde entao)
--   public.icp_data.bitrix_id .................. 0 linhas preenchidas em 102
--   public.external_seller_map ................. 0 linhas com external_source='bitrix24'
--   public.quotes_inbound ...................... 0 linhas com source='bitrix24'
--   public.quote_sync_inbound_log .............. 0 linhas com source='bitrix24'
--   public.integration_connections ............. 0 linhas com kind='bitrix24'
--   supabase/functions/bitrix24-* .............. nenhuma edge existe
--   cron.job ................................... nenhum job com bitrix
--   dependencias ............................... 0 FK apontando para as duas estruturas;
--                                                o unico gatilho e o updated_at da propria tabela
--
-- Ou seja: nenhum dado de negocio depende do Bitrix. So restou log de falha.
-- A migracao 20270220000000_icp_nativo_sem_bitrix ja transferiu o ICP
-- (que era mantido pela edge bitrix24-sync) para o trigger nativo em clients.
--
-- O que esta migracao faz:
--   1. `icp_data.bitrix_id` sai, junto com os indices unico `ux_icp_data_bitrix_id`
--      e simples `idx_icp_data_bitrix_id` (o unico so existia para habilitar o
--      `onConflict` do upsert do bitrix24-sync; o ICP agora e identificado por client_id).
--   2. `bitrix24_sync_logs` e apagada junto com o indice e o gatilho — 836 linhas de
--      erro de uma integracao que nao existe mais. O historico fica no git ate
--      este commit (edge `bitrix24-sync`, tabela e policy recuperaveis dele).
--   3. `public.purge_old_telemetry` volta sem `bitrix24_sync_logs` na lista: e o
--      mesmo corpo da 20261230160000 com a linha da tabela fora. Sem isso o
--      `DROP TABLE` derrubaria a funcao (nao ha mais o que preservar, a tabela saiu).
--   4. O valor 'bitrix24' do enum integration_kind NAO sai: remover valor de
--      enum exige recriar o tipo e derrubar dependentes; e o tipo e generico
--      (database, n8n, mcp, webhook, other) e pode voltar a ser usado por outra
--      origem um dia. Fica como valor legado inofensivo.
--   5. As listas de origem permitidas (external_seller_map, quotes_inbound,
--      quote_sync_inbound_log) mantem 'bitrix24' pelo mesmo motivo: sao CHECK
--      de dado historico, nao dependencia de codigo.
--
-- Reverter: as estruturas voltam, mas os dados nao (o dump esta no commit
-- anterior). Reverter NAO deve ser feito sem o dono decidir.

BEGIN;

DROP INDEX IF EXISTS public.ux_icp_data_bitrix_id;
DROP INDEX IF EXISTS public.idx_icp_data_bitrix_id;

DROP TRIGGER IF EXISTS trg_bitrix24_sync_logs_updated_at ON public.bitrix24_sync_logs;
DROP INDEX IF EXISTS public.idx_bitrix24_sync_logs_created_at;
DROP TABLE IF EXISTS public.bitrix24_sync_logs;

ALTER TABLE public.icp_data DROP COLUMN IF EXISTS bitrix_id;

-- Copia da 20261230160000_auditoria_guardada_para_sempre.sql, com
-- `{"t":"bitrix24_sync_logs", "c":"created_at"}` fora da lista de alvos.
CREATE OR REPLACE FUNCTION public.purge_old_telemetry(_retention_days integer DEFAULT 90)
 RETURNS TABLE(table_name text, rows_deleted bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  targets jsonb := '[
    {"t":"web_vitals_samples",       "c":"created_at"},
    {"t":"access_denied_logs",       "c":"created_at"},
    {"t":"page_analytics",           "c":"created_at"},
    {"t":"geo_access_logs",          "c":"created_at"},
    {"t":"rate_limit_logs",          "c":"created_at"},
    {"t":"integration_logs",         "c":"timestamp"},
    {"t":"login_attempts",           "c":"created_at"},
    {"t":"mfa_verification_attempts","c":"created_at"}
  ]'::jsonb;
  item jsonb;
  cutoff timestamptz := now() - make_interval(days => _retention_days);
  affected bigint;
BEGIN
  IF _retention_days < 1 THEN
    RAISE EXCEPTION 'retention_days must be >= 1';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(targets) LOOP
    EXECUTE format(
      'DELETE FROM public.%I WHERE %I < $1',
      item->>'t', item->>'c'
    ) USING cutoff;
    GET DIAGNOSTICS affected = ROW_COUNT;
    table_name := item->>'t';
    rows_deleted := affected;
    RETURN NEXT;
  END LOOP;
END;
$function$;

DO $pos$
DECLARE
  _def text;
BEGIN
  -- Pos-condicao: o que a migracao prometeu saiu de verdade.
  IF to_regclass('public.bitrix24_sync_logs') IS NOT NULL THEN
    RAISE EXCEPTION 'pos: bitrix24_sync_logs continua em public';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='icp_data' AND column_name='bitrix_id') THEN
    RAISE EXCEPTION 'pos: icp_data.bitrix_id continua existindo';
  END IF;
  SELECT pg_get_functiondef(p.oid) INTO _def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname='public' AND p.proname='purge_old_telemetry';
  IF _def IS NULL THEN
    RAISE EXCEPTION 'pos: purge_old_telemetry sumiu';
  END IF;
  IF _def LIKE '%bitrix24_sync_logs%' THEN
    RAISE EXCEPTION 'pos: purge_old_telemetry ainda cita bitrix24_sync_logs';
  END IF;
END
$pos$;

COMMIT;
