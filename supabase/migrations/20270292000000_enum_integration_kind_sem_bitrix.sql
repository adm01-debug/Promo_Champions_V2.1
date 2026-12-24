-- Substituicao do Bitrix24: o valor `bitrix24` sai do enum `integration_kind`.
--
-- O banco ja nao tem nenhum vestigio do Bitrix24 em tabelas, colunas ou
-- funcoes. Sobravam tres CHECKs e este enum aceitando o valor, o que deixava
-- o sistema pronto para receber uma conexao com um CRM que nao usamos mais.
--
-- `integration_connections` esta vazia (0 linhas, medido em 24/12/2026), e e
-- a unica tabela que usa este tipo. Por isso o recriar do tipo nao tem linha
-- para migrar: nenhuma conversao de dado e necessaria.
--
-- Se por algum motivo aparecer linha usando 'bitrix24', o INSERT do recriar
-- falha alto e a transacao inteira volta. Preferimos quebrar aqui a converter
-- em silencio uma conexao viva para outro tipo.

BEGIN;

-- Guarda de sanidade: aborta se houver qualquer linha a migrar.
DO $$
DECLARE v_n INT;
BEGIN
  SELECT count(*) INTO v_n FROM public.integration_connections WHERE kind::text = 'bitrix24';
  IF v_n > 0 THEN
    RAISE EXCEPTION 'Existem % conexao(oes) com kind=bitrix24 — migre antes de remover o valor do enum', v_n;
  END IF;
END $$;

ALTER TYPE public.integration_kind RENAME TO integration_kind_antigo;

CREATE TYPE public.integration_kind AS ENUM ('database', 'n8n', 'mcp', 'webhook', 'other');

ALTER TABLE public.integration_connections
  ALTER COLUMN kind TYPE public.integration_kind
  USING kind::text::public.integration_kind;

DROP TYPE public.integration_kind_antigo;

COMMENT ON TYPE public.integration_kind IS
  'Tipo de conexao externa. O valor bitrix24 foi removido em 24/12/2026 (substituicao do Bitrix24 pelos sistemas proprios).';

COMMIT;

-- Os tres CHECKs de origem tambem aceitavam 'bitrix24'. Medido em 24/12/2026,
-- nenhuma linha usa esse valor: external_seller_map tem 11 gift_store + 1
-- promogifts; quote_sync_inbound_log tem 2.800 v4; quotes_inbound tem 2
-- gift_store + 154 promogifts.
BEGIN;

ALTER TABLE public.external_seller_map DROP CONSTRAINT IF EXISTS chk_external_seller_map_source_allowed;
ALTER TABLE public.external_seller_map
  ADD CONSTRAINT chk_external_seller_map_source_allowed
  CHECK (external_source = ANY (ARRAY['gift_store'::text, 'promogifts'::text, 'n8n'::text, 'manual'::text, 'api'::text]));

ALTER TABLE public.quote_sync_inbound_log DROP CONSTRAINT IF EXISTS chk_qs_inbound_log_source_allowed;
ALTER TABLE public.quote_sync_inbound_log
  ADD CONSTRAINT chk_qs_inbound_log_source_allowed
  CHECK (source = ANY (ARRAY['gift_store'::text, 'promogifts'::text, 'manual'::text, 'api'::text, 'webhook'::text, 'n8n'::text, 'v4'::text]));

ALTER TABLE public.quotes_inbound DROP CONSTRAINT IF EXISTS chk_quotes_inbound_source_allowed;
ALTER TABLE public.quotes_inbound
  ADD CONSTRAINT chk_quotes_inbound_source_allowed
  CHECK (source = ANY (ARRAY['gift_store'::text, 'manual'::text, 'api'::text, 'webhook'::text, 'promogifts'::text]));

COMMIT;
