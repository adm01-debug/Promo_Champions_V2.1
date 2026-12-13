-- [Etapa 079 - 04-PLANO.md] Restricoes de valor nas tabelas centrais do dinheiro.
--
-- PROBLEMA (A-50)
-- `commissions` tem PK, UNIQUE e CHECK de status, mas nenhum CHECK de valor:
-- `base_amount`, `percentage` e `commission_amount` aceitam negativo.
-- `quote_items` tinha somente a PK (1159 linhas medidas em 12/12/2026), com
-- nada sobre `unit_price`, `total_price` ou `quantity`.
-- O padrao ja existe e nao foi estendido: `sales` tem `sales_amount_positive`,
-- `products` tem `products_price_positive`.
--
-- CAUSA RAIZ
-- As restricoes foram aplicadas a algumas tabelas da cadeia de dinheiro e nao
-- as centrais.
--
-- MEDICAO ANTES (12/12/2026, PostgREST com chave de servico - exata, via
-- content-range; nenhuma linha foi lida inteira nem escrita)
--   commissions  : 944 linhas | base_amount < 0 : 0 | commission_amount < 0 : 0
--                  percentage < 0 : 0 | percentage > 100 : 0 | nulos : 0 em
--                  base_amount, commission_amount e percentage | maximo: 5.0
--   quote_items  : 1159 linhas | unit_price < 0 : 0 | total_price < 0 : 0
--                  quantity <= 0 : 0 | unit_price / total_price / quantity
--                  nulos : 0
-- Ou seja: nenhuma linha viola as restricoes, entao entrar como NOT VALID e
-- validar na mesma migration nao reescreve nem bloqueia a tabela por muito
-- tempo (VALIDATE usa lock fraco).
--
-- TETO DE PERCENTUAL
-- `percentage <= 100` e uma decisao de negocio (o plano pede confirmacao antes:
-- bonus pode usar percentual acima de 100%). Com o maximo medido em 5.0 e a
-- resolucao de comissao limitada a `commission_rules.percentage`, o teto nao
-- quebra nada hoje, e a constraint e dropavel em uma linha se o negocio
-- precisar. Aprovacao humana obrigatoria de qualquer forma (DDL em producao).
--
-- Idempotente: DROP CONSTRAINT IF EXISTS antes de cada ADD, e VALIDATE e
-- idempotente por natureza.

-- 1) commissions
ALTER TABLE public.commissions DROP CONSTRAINT IF EXISTS commissions_base_amount_non_negative;
ALTER TABLE public.commissions ADD CONSTRAINT commissions_base_amount_non_negative
  CHECK (base_amount >= 0) NOT VALID;
ALTER TABLE public.commissions VALIDATE CONSTRAINT commissions_base_amount_non_negative;

ALTER TABLE public.commissions DROP CONSTRAINT IF EXISTS commissions_commission_amount_non_negative;
ALTER TABLE public.commissions ADD CONSTRAINT commissions_commission_amount_non_negative
  CHECK (commission_amount >= 0) NOT VALID;
ALTER TABLE public.commissions VALIDATE CONSTRAINT commissions_commission_amount_non_negative;

ALTER TABLE public.commissions DROP CONSTRAINT IF EXISTS commissions_percentage_range;
ALTER TABLE public.commissions ADD CONSTRAINT commissions_percentage_range
  CHECK (percentage >= 0 AND percentage <= 100) NOT VALID;
ALTER TABLE public.commissions VALIDATE CONSTRAINT commissions_percentage_range;

-- 2) quote_items
ALTER TABLE public.quote_items DROP CONSTRAINT IF EXISTS quote_items_unit_price_non_negative;
ALTER TABLE public.quote_items ADD CONSTRAINT quote_items_unit_price_non_negative
  CHECK (unit_price >= 0) NOT VALID;
ALTER TABLE public.quote_items VALIDATE CONSTRAINT quote_items_unit_price_non_negative;

ALTER TABLE public.quote_items DROP CONSTRAINT IF EXISTS quote_items_total_price_non_negative;
ALTER TABLE public.quote_items ADD CONSTRAINT quote_items_total_price_non_negative
  CHECK (total_price >= 0) NOT VALID;
ALTER TABLE public.quote_items VALIDATE CONSTRAINT quote_items_total_price_non_negative;

ALTER TABLE public.quote_items DROP CONSTRAINT IF EXISTS quote_items_quantity_positive;
ALTER TABLE public.quote_items ADD CONSTRAINT quote_items_quantity_positive
  CHECK (quantity > 0) NOT VALID;
ALTER TABLE public.quote_items VALIDATE CONSTRAINT quote_items_quantity_positive;
