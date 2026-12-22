-- O orçamento passa a guardar a empresa e o contato do Singu que o Promo Gifts envia.
--
-- Por que existe: o dono do cadastro de clientes é o Singu. O Gifts já manda
-- `quote.singu_empresa_id` no webhook, mas o validador descartava o campo e o
-- Champions não tinha onde gravá-lo. Sem esse id, o pedido não consegue avisar
-- o ecossistema (o contrato `pedido.criado` exige `ids.singu_empresa_id`).
--
-- Tipo `text`, sem FK: o id é de outro banco (mesma decisão de
-- quote_client_approval_evidence.singu_contact_id). Colunas anuláveis: orçamento
-- antigo ou criado à mão continua sem vínculo. Não muda RLS nem grants: as
-- colunas herdam as políticas de `quotes`.

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS singu_empresa_id text,
  ADD COLUMN IF NOT EXISTS singu_contato_id text;

COMMENT ON COLUMN public.quotes.singu_empresa_id IS
  'Id da empresa no Singu (dono do cadastro de clientes), enviado pelo Promo Gifts no webhook do orçamento.';
COMMENT ON COLUMN public.quotes.singu_contato_id IS
  'Id do contato no Singu escolhido no orçamento, enviado pelo Promo Gifts no webhook.';

CREATE INDEX IF NOT EXISTS idx_quotes_singu_empresa_id
  ON public.quotes (singu_empresa_id) WHERE singu_empresa_id IS NOT NULL;

-- POS-CHECK (somente leitura, depois do merge e do próximo orçamento vindo do Gifts):
--   SELECT count(*) FILTER (WHERE singu_empresa_id IS NOT NULL) AS com_empresa,
--          count(*) FILTER (WHERE singu_contato_id IS NOT NULL) AS com_contato
--     FROM public.quotes WHERE source = 'gift_store' AND created_at > now() - interval '7 days';
