-- Bitrix24 sai do ecossistema de dados: remove o que sobrou de estrutura.
-- types-drift: pre-migration
--
-- Medido em producao (24/12/2026, leitura REST com service role):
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
--
-- Ou seja: nenhum dado de negocio depende do Bitrix. So restou log de falha.
-- A migracao 20270220000000_icp_nativo_sem_bitrix ja transferiu o ICP
-- (que era mantido pela edge bitrix24-sync) para o trigger nativo em clients.
--
-- O que esta migracao faz:
--   1. `icp_data.bitrix_id` sai, junto com o indice unico
--      `ux_icp_data_bitrix_id` (criado em 20261001190000 so para habilitar o
--      `onConflict` do upsert do bitrix24-sync). Ela so servia para casar a
--      portal; o ICP agora e identificado por client_id.
--   2. `bitrix24_sync_logs` e apagada junto com o indice — 836 linhas de erro
--      de uma integracao que nao existe mais. O historico fica no git (edge
--      `bitrix24-sync` e a tabela continuam recuperaveis ate este commit).
--   3. O valor 'bitrix24' do enum integration_kind NAO sai: remover valor de
--      enum exige recriar o tipo e derrubar dependentes; e o tipo e generico
--      (database, n8n, mcp, webhook, other) e pode voltar a ser usado por outra
--      origem um dia. Fica como valor legado inofensivo.
--   4. As listas de origem permitidas (external_seller_map, quotes_inbound,
--      quote_sync_inbound_log) mantem 'bitrix24' pelo mesmo motivo: sao CHECK
--      de dado historico, nao dependencia de codigo.
--
-- Reverter: as estruturas voltam, mas os dados nao (o dump esta no commit
-- anterior). Reverter NAO deve ser feito sem o dono decidir.

DROP INDEX IF EXISTS public.ux_icp_data_bitrix_id;

DROP INDEX IF EXISTS public.idx_bitrix24_sync_logs_created_at;

DROP TABLE IF EXISTS public.bitrix24_sync_logs;

ALTER TABLE public.icp_data DROP COLUMN IF EXISTS bitrix_id;
