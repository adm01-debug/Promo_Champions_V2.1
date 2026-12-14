-- Etapa 162 — Corrigir o truncamento do relatorio de atividades da equipe.
--
-- Antes: `useSalespersonActivityReport` pedia `activities.select('*')` do periodo
-- inteiro, sem limite. `activities` ja passava de 2.229 linhas e o PostgREST
-- corta em 1000 por padrao: um periodo amplo mostrava MENOS atividade do que
-- houve, sem erro na tela.
--
-- Correcao: a contagem passa a acontecer no banco. A resposta sai de milhares de
-- linhas para dezenas (uma por vendedor x tipo x desfecho), entao o corte deixa
-- de existir. `fetchAllRows` tambem resolveria o corte, mas trazendo tudo para
-- contar no navegador.
--
-- SECURITY INVOKER de proposito: as policies de RLS de `activities` continuam
-- valendo para quem chama, e a funcao nao amplia visao de ninguem.
--
-- types-drift: pre-migration

CREATE OR REPLACE FUNCTION public.fn_activity_counts_by_salesperson(
  p_start timestamptz,
  p_end   timestamptz
)
RETURNS TABLE (
  salesperson_id uuid,
  activity_type  text,
  outcome        text,
  total          bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  SELECT
    a.salesperson_id,
    a.activity_type,
    a.outcome,
    count(*)::bigint AS total
  FROM public.activities AS a
  WHERE a.deleted_at IS NULL
    AND a.created_at >= p_start
    AND a.created_at <= p_end
    AND a.salesperson_id IS NOT NULL
  GROUP BY a.salesperson_id, a.activity_type, a.outcome
$$;

COMMENT ON FUNCTION public.fn_activity_counts_by_salesperson(timestamptz, timestamptz) IS
  'Contagem de atividades por vendedor/tipo/desfecho no periodo. Substitui o select(*)
   que era cortado em 1000 linhas pelo PostgREST no relatorio de atividades da equipe.';

REVOKE ALL ON FUNCTION public.fn_activity_counts_by_salesperson(timestamptz, timestamptz)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_activity_counts_by_salesperson(timestamptz, timestamptz)
  TO authenticated, service_role;
