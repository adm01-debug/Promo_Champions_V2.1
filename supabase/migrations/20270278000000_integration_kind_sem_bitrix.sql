-- types-drift: pre-migration
-- Ultima estrutura do Bitrix24 no banco: o valor 'bitrix24' do enum public.
-- integration_kind, usado so pela coluna integration_connections.kind.
--
-- Medido em producao em 2026-12-24, antes de mudar:
--   integration_connections = 0 linhas (a tabela inteira)
--   nenhuma funcao de negocio (pg_proc.prosrc ILIKE '%bitrix%')
--   nenhuma view (pg_views.definition ILIKE '%bitrix%')
--   pg_depend do tipo: 1 dependencia interna (a propria coluna)
-- Ou seja, nenhum dado e nenhum objeto depende do valor.
--
-- Postgres nao tem ALTER TYPE ... DROP VALUE: a unica via e recriar o tipo e
-- trocar a coluna, dentro da mesma transacao. Como a tabela esta vazia, a
-- conversao nao toca em dado nenhum. Se alguma linha usasse 'bitrix24', o
-- CAST para o tipo novo falharia (o valor nao existiria mais) e o ROLLBACK
-- desfaria tudo — nada seria apagado em silencio.
--
-- O equivalente funcional ja existe no ecossistema: as integracoes entram por
-- webhook (promogifts, gift_store, multichannel, promo_design, promo_finance,
-- v4) e a conexao generica e 'webhook' ou 'other'. Nenhuma funcionalidade
-- deixa de existir com a saida deste valor.

BEGIN;

DO $$
DECLARE
  v_linhas bigint;
BEGIN
  SELECT count(*) INTO v_linhas
  FROM public.integration_connections
  WHERE kind::text = 'bitrix24';

  IF v_linhas > 0 THEN
    RAISE EXCEPTION
      'integration_connections tem % linha(s) com kind = bitrix24: migrar antes de remover o valor do enum', v_linhas;
  END IF;
END $$;

-- O tipo antigo e mantido com sufixo _old ate o fim da transacao: as policies
-- da tabela referenciam a coluna, entao ela nao pode ficar sem tipo em
-- momento algum.
CREATE TYPE public.integration_kind_novo AS ENUM ('database', 'n8n', 'mcp', 'webhook', 'other');

ALTER TABLE public.integration_connections
  ALTER COLUMN kind DROP DEFAULT;

ALTER TABLE public.integration_connections
  ALTER COLUMN kind TYPE public.integration_kind_novo
  USING kind::text::public.integration_kind_novo;

ALTER TYPE public.integration_kind RENAME TO integration_kind_old;
ALTER TYPE public.integration_kind_novo RENAME TO integration_kind;

ALTER TABLE public.integration_connections
  ALTER COLUMN kind SET DEFAULT 'other'::public.integration_kind;

DROP TYPE public.integration_kind_old;

DO $$
DECLARE
  v_valores text;
BEGIN
  SELECT string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder)
    INTO v_valores
  FROM pg_enum e
  JOIN pg_type t ON t.oid = e.enumtypid
  JOIN pg_namespace n ON n.oid = t.typnamespace
  WHERE t.typname = 'integration_kind' AND n.nspname = 'public';

  IF v_valores <> 'database, n8n, mcp, webhook, other' THEN
    RAISE EXCEPTION 'integration_kind ficou com os valores [%]', v_valores;
  END IF;
END $$;

COMMIT;

-- Os tres CHECKs de coluna de origem tambem aceitavam 'bitrix24'. Nenhum dado
-- os usa: medido em 24/12/2026 no projeto oficial, external_seller_map tem 11
-- linhas gift_store + 1 promogifts; quote_sync_inbound_log tem 2.800 v4;
-- quotes_inbound tem 2 gift_store + 154 promogifts. Zero linhas bitrix24.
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
