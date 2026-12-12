-- Etapa 077 / achado do gate SQL Suites: `20261219250000_check_status_quotes.sql`
-- fechou o vocabulario de `public.quotes.status` sem o valor que o proprio
-- codigo grava ao converter a cotacao.
--
-- Medido no banco oficial em 12/12/2026 (REST, chave de servico):
--   approved 215 | expired 129 | converted 128 | draft 50 | rejected 43 | won 13
--
-- `converted` NAO estava no vocabulario, entao:
--   1. o trigger de conversao (`... SET sale_id = v_sale_id, status = 'converted'`,
--      presente em 20261214100000 e anteriores) viola o CHECK e a conversao de
--      orcamento em pedido falha em producao;
--   2. os 128 registros que ja estao com esse valor ficariam impossiveis de
--      editar: qualquer UPDATE revalida o CHECK.
--   3. `supabase/tests/quote-to-sale-stress.sql:133` e o `retry` do runner
--      falham pelo mesmo motivo (new row violates check constraint).
--
-- `cancelled`, `lost` e `open` aparecem em `20260707114644` mas nao em nenhuma
-- linha real deste banco; ficam de fora para nao ampliar o vocabulario sem
-- medicao. `converted` e o unico que o codigo escreve e que existe de fato.
--
-- A constraint continua NOT VALID (nao varre historico) — os 128 registros ja
-- satisfazem o novo CHECK, e validar o historico inteiro segue a Etapa 078.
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
