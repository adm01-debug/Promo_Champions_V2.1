-- Etapa 077 (docs/qa/04-PLANO.md, achado A-126): `public.quotes.status` nasceu
-- `text` livre, sem CHECK, e a maquina de estados de
-- 20261001213000_status_transitions_state_machine.sql cobre `sales` e
-- `commissions`, nao `quotes`. O front compara por igualdade
-- (src/hooks/useQuotes.ts:126-140), entao um valor fora do vocabulario faz a
-- cotacao desaparecer dos filtros/indicadores sem erro visivel.
--
-- Vocabulario levantado no codigo (nao ha acesso a producao nesta sessao —
-- ver corpo da PR):
--   - draft/sent/approved/rejected/expired: unico vocabulario que o front
--     escreve (src/hooks/useQuotes.ts:77-81 QUOTE_STATUSES) e que o webhook
--     externo normaliza para (supabase/functions/receive-quote-webhook/
--     status-mapping.ts QUOTE_STATUS_MAP) — unico par com medicao real
--     registrada em src/hooks/useQuotes.ts:230-233 (86 approved, 43 rejected,
--     129 expired em 02/12/2026, zero fora desse conjunto).
--   - accepted/won: `public.fn_convert_quote_to_sale` aceita
--     `status NOT IN ('accepted','approved','won')` como unica causa de
--     INVALID_STATUS (supabase/schema.sql, fn_convert_quote_to_sale) e os
--     specs de tests/e2e/helpers/quote-to-sale-helpers.ts semeiam quotes
--     com esses dois valores para exercitar esse caminho. Excluir qualquer
--     um dos dois do CHECK quebraria essa RPC/os e2e na primeira escrita
--     nova — por isso entram no vocabulario mesmo sem uso hoje pelo front.
--
-- Este CHECK entra como NOT VALID: passa a valer para INSERT/UPDATE
-- imediatamente (nenhum valor fora da lista pode ser escrito a partir de
-- agora), sem varrer o historico, para a migration nao falhar num dado
-- legado desconhecido (nao temos leitura de producao nesta sessao para
-- confirmar que nao existe). Validar o CHECK contra o historico e a Etapa
-- 078 (docs/qa/04-PLANO.md), depois de combinar o vocabulario com o dono e
-- limpar o que sobrar fora da lista.
--
-- Nao altera nenhum valor existente. Nao cria trigger/enforcement em
-- `quotes` (fora do escopo desta etapa) — so registra as transicoes
-- conhecidas em `status_transitions` para quando esse enforcement existir.
-- Transicoes abaixo seguem o unico fluxo observado no codigo (nenhuma tela
-- ou RPC reabre approved/rejected/expired/accepted/won de volta para
-- draft/sent — src/components/quotes/QuoteCard.tsx:172-217,
-- supabase/functions/check-quote-expiration/index.ts:49-103):
--   draft/sent (abertos)       -> draft/sent/approved/rejected/expired/accepted/won
--   approved/rejected/expired/
--   accepted/won (terminais)   -> nenhuma (sem reabertura observada)
--
-- Rollback:
--   DELETE FROM public.status_transitions WHERE entity = 'quotes';
--   ALTER TABLE public.quotes DROP CONSTRAINT IF EXISTS quotes_status_check;

ALTER TABLE public.quotes
  DROP CONSTRAINT IF EXISTS quotes_status_check;
ALTER TABLE public.quotes
  ADD CONSTRAINT quotes_status_check
  CHECK (
    status = ANY (ARRAY[
      'draft'::text, 'sent'::text, 'approved'::text, 'rejected'::text,
      'expired'::text, 'accepted'::text, 'won'::text
    ])
  ) NOT VALID;

INSERT INTO public.status_transitions (entity, status_origem, status_destino)
SELECT 'quotes', o.s, d.d
FROM (VALUES ('draft'), ('sent')) AS o(s)
CROSS JOIN (
  VALUES ('draft'), ('sent'), ('approved'), ('rejected'), ('expired'),
         ('accepted'), ('won')
) AS d(d)
WHERE o.s <> d.d
ON CONFLICT DO NOTHING;
