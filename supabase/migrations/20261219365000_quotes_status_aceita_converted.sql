-- Achado do gate "SQL Suites (static + remote)": a migration
-- 20261219250000_check_status_quotes.sql fechou o vocabulario de
-- public.quotes.status sem o valor que o proprio codigo grava ao converter a
-- cotacao em pedido.
--
-- Estado medido no banco oficial (usyxfpqlsspldubptrdl) em 12/12/2026:
--   approved 215 | expired 129 | converted 128 | draft 50 | rejected 43 | won 13
-- E o constraint vigente:
--   CHECK (status = ANY (ARRAY['draft','sent','approved','rejected','expired',
--                              'accepted','won'])) NOT VALID
--
-- Consequencias do vocabulario fechado:
--   1. o trigger de conversao (SET sale_id = v_sale_id, status = 'converted')
--      viola o CHECK, e a conversao de orcamento em pedido falha em producao;
--   2. os 128 registros que ja estao com esse valor ficam impossiveis de
--      editar: qualquer UPDATE revalida o CHECK da linha;
--   3. supabase/tests/quote-to-sale-stress.sql:133 falha pelo mesmo motivo
--      ("new row for relation \"quotes\" violates check constraint
--      \"quotes_status_check\"", SQLSTATE 23514).
--
-- 'cancelled', 'lost' e 'open' aparecem em 20260707114644 mas nao existem em
-- nenhuma linha real deste banco; ficam de fora para nao ampliar o vocabulario
-- sem medicao. 'converted' e o unico que o codigo escreve e que existe de fato.
--
-- O constraint continua NOT VALID (nao varre historico): os 128 registros ja
-- satisfazem o novo CHECK, e a validacao do historico inteiro segue em etapa
-- propria. A lista nova e superconjunto estrito da anterior, portanto nenhuma
-- garantia e reduzida e nenhum dado existente e alterado ou apagado.
--
-- Versao: 20261219365000 foi escolhida de proposito entre a maior versao da
-- base (20261219360000) e as migrations ainda pendentes em PRs abertas
-- (20261219370000 e 20261219380000), para nao reprovar nenhuma delas na regra
-- "versao estritamente maior que a maior versao da base" do
-- scripts/check-migrations.mjs.
--
-- Rollback:
--   ALTER TABLE public.quotes DROP CONSTRAINT IF EXISTS quotes_status_check;
--   -- e reaplicar 20261219250000_check_status_quotes.sql

ALTER TABLE public.quotes
  DROP CONSTRAINT IF EXISTS quotes_status_check;

ALTER TABLE public.quotes
  ADD CONSTRAINT quotes_status_check
  CHECK (
    status = ANY (ARRAY[
      'draft'::text, 'sent'::text, 'approved'::text, 'rejected'::text,
      'expired'::text, 'accepted'::text, 'won'::text, 'converted'::text
    ])
  ) NOT VALID;
