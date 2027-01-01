-- Desfazer de 20270419000000_e263_carteira_do_singu.sql
--
-- Volta eventos_tratador_do_sistema e fn_convert_quote_to_sale ao corpo que esta
-- em supabase/schema.sql da main, apaga as duas tabelas e as funcoes privadas
-- do tratador e os indices novos. Nao mexe em client_portfolio, lead_routing_log
-- nem em clients: as trocas de carteira ja feitas sao historico do CRM.
-- A coluna clients.singu_contato_id ja existia (nao e criada aqui); e zerada e
-- removida so se foi esta migration que a criou.
BEGIN;
SET LOCAL lock_timeout = '10s';

-- private.singu_tratar_evento, private.singu_carteira_aplicar,
-- private.singu_contato_alterado, private.singu_vendedor_por_responsavel e
-- private.singu_responsavel_avisar
DROP FUNCTION IF EXISTS private.singu_tratar_evento(uuid);
DROP FUNCTION IF EXISTS private.singu_carteira_aplicar(text, text, uuid, timestamptz, uuid);
DROP FUNCTION IF EXISTS private.singu_contato_alterado(uuid);
DROP FUNCTION IF EXISTS private.singu_vendedor_por_responsavel(text);
DROP FUNCTION IF EXISTS private.singu_responsavel_avisar(text, text, text);

DROP TABLE IF EXISTS private.singu_responsavel_pendente;
DROP TABLE IF EXISTS private.singu_responsavel_aplicado;

DROP INDEX IF EXISTS public.ux_client_singu_empresa_id;
DROP INDEX IF EXISTS public.idx_clients_singu_contato_id;
