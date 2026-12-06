-- Rivalidades da arena: a view procurava uma chave que nunca foi gravada.
--
-- CAUSA RAIZ
--
-- public.race_rivalries_view filtra `metadata ? 'overtaken_id'` e lê
-- `metadata ->> 'overtaken_id'` (definição vigente em supabase/schema.sql:23641
-- e :23645). O único produtor de evento de ultrapassagem no sistema é a edge
-- function process-race-event, que grava `metadata: { overtaken: otherId }`
-- (supabase/functions/process-race-event/index.ts:272) — chave `overtaken`,
-- sem `_id`. Resultado: o WHERE nunca casa, a view devolve zero linha desde que
-- nasceu (2026-04-18) e o componente RivalryBadge, pronto desde então, nunca
-- teve nada para mostrar.
--
-- O QUE MUDA
--
-- A view passa a aceitar as duas grafias, com COALESCE. Corrigir a view em vez
-- da function tem duas vantagens: recupera o histórico JÁ gravado com a chave
-- `overtaken` (que seria perdido se só a function mudasse) e não altera o
-- formato de resposta de uma edge function que o front consome
-- (src/hooks/race/useRaceTrigger.ts:9).
--
-- Só a definição da view muda. Nenhuma linha de dado é tocada, nenhum grant e
-- nenhuma policy mudam: security_invoker continua ligado, então a RLS de
-- public.race_events segue valendo para quem consulta.

CREATE OR REPLACE VIEW public.race_rivalries_view
    WITH (security_invoker = true)
AS
WITH overtake_pairs AS (
         SELECT race_events.season_id,
            race_events.salesperson_id AS overtaker_id,
            (COALESCE(race_events.metadata ->> 'overtaken_id'::text,
                      race_events.metadata ->> 'overtaken'::text))::uuid AS overtaken_id,
            race_events.created_at
           FROM race_events
          WHERE race_events.event_type = 'overtake'::text
            AND (race_events.metadata ? 'overtaken_id'::text
                 OR race_events.metadata ? 'overtaken'::text)
            AND ((COALESCE(race_events.metadata ->> 'overtaken_id'::text,
                           race_events.metadata ->> 'overtaken'::text))::uuid) IS NOT NULL
        ), normalized AS (
         SELECT overtake_pairs.season_id,
            LEAST(overtake_pairs.overtaker_id, overtake_pairs.overtaken_id) AS rival_a,
            GREATEST(overtake_pairs.overtaker_id, overtake_pairs.overtaken_id) AS rival_b,
            overtake_pairs.created_at
           FROM overtake_pairs
          WHERE overtake_pairs.overtaker_id <> overtake_pairs.overtaken_id
        )
 SELECT season_id,
    rival_a,
    rival_b,
    count(*)::integer AS swap_count,
    max(created_at) AS last_swap_at
   FROM normalized
  GROUP BY season_id, rival_a, rival_b
 HAVING count(*) >= 3;

COMMENT ON VIEW public.race_rivalries_view IS
  'Pares de vendedores com >= 3 ultrapassagens entre si na mesma temporada (rivalidades). Aceita metadata.overtaken_id e metadata.overtaken: process-race-event grava a segunda grafia.';
