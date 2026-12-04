-- support_tickets: UNIQUE (source, external_id) sem predicado, para o upsert
-- do helpdesk-sync conseguir inferir o índice.
--
-- POR QUE
--
-- `supabase/functions/helpdesk-sync/index.ts` grava assim:
--
--   .upsert(rows, { onConflict: "source,external_id" })
--
-- e o único índice único sobre essas colunas era PARCIAL:
--
--   CREATE UNIQUE INDEX uniq_support_tickets_external
--     ON public.support_tickets (source, external_id)
--    WHERE (external_id IS NOT NULL);
--
-- O PostgREST não passa predicado no ON CONFLICT, então o Postgres não infere
-- índice parcial e responde 42P10 ("there is no unique or exclusion constraint
-- matching the ON CONFLICT specification"). E o erro era engolido pela
-- function: `upserted` virava 0 e a resposta seguia `ok: true` — o sync de
-- helpdesk nunca gravou nada, dizendo que tinha dado certo.
--
-- O índice novo é equivalente na prática: em Postgres, UNIQUE trata cada NULL
-- como distinto, então as 146 linhas atuais (todas com external_id NULL,
-- medido em 02/12/2026) continuam permitidas, e dois tickets do mesmo provedor
-- com o mesmo external_id continuam proibidos. A diferença é só que este o
-- PostgREST consegue inferir.
--
-- O parcial é removido depois, por ser redundante — mantê-lo custaria uma
-- segunda árvore para a mesma regra.
--
-- Verificação depois de aplicar:
--   SELECT indexname, indexdef FROM pg_indexes
--    WHERE schemaname='public' AND tablename='support_tickets';

CREATE UNIQUE INDEX IF NOT EXISTS uniq_support_tickets_source_external
  ON public.support_tickets (source, external_id);

DROP INDEX IF EXISTS public.uniq_support_tickets_external;

COMMENT ON INDEX public.uniq_support_tickets_source_external IS
  'Idempotência do helpdesk-sync: UNIQUE sem predicado para o PostgREST inferir no onConflict=source,external_id. O parcial anterior (WHERE external_id IS NOT NULL) causava 42P10 silencioso.';
