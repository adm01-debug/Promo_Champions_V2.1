-- Bitrix24 sai do ecossistema: os tres primeiros comentarios de coluna ainda
-- descrevem CHECKs que aceitavam 'bitrix24'. Os CHECKs foram removidos das
-- tabelas em migrations anteriores, mas o COMMENT ficou para tras e passou a
-- documentar uma validacao que nao existe mais. Um agente que leia o schema
-- por esses comentarios conclui que ainda da para gravar source='bitrix24'.
--
-- Medido em producao em 2026-12-25, antes de mudar:
--   pg_constraint ... condef ilike '%bitrix24%'  ......... 0 linhas
--   external_seller_map  where external_source='bitrix24'   0 linhas
--   quote_sync_inbound_log where source='bitrix24'  ........ 0 linhas
--   quotes_inbound where source='bitrix24'  ................. 0 linhas
--   pg_enum ... enumlabel='bitrix24'  ...................... 0 linhas
--   pg_proc.prosrc ilike '%bitrix%'  ....................... 0 linhas
-- Nenhuma DDL de estrutura muda aqui: so o texto que o banco publica sobre si.

BEGIN;

COMMENT ON COLUMN public.external_seller_map.external_source IS
  'Origem do cadastro do vendedor externo. O CHECK de valores foi removido; o valor bitrix24 deixou de existir em 24/12/2026, quando o Bitrix24 saiu do ecossistema.';

COMMENT ON COLUMN public.integration_connections.kind IS
  'Tipo de conexao externa. O valor bitrix24 foi removido do enum integration_kind em 24/12/2026 (substituicao do Bitrix24 pelos sistemas proprios).';

COMMENT ON COLUMN public.quote_sync_inbound_log.source IS
  'Origem do lote de sincronizacao. O CHECK de valores foi removido; o valor bitrix24 deixou de existir em 24/12/2026.';

COMMENT ON COLUMN public.quotes_inbound.source IS
  'Origem da cotacao recebida. O CHECK de valores foi removido; o valor bitrix24 deixou de existir em 24/12/2026.';

COMMIT;
