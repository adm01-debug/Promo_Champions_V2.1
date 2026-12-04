-- Cluster sla-sem-politica: SLA volta a ter politica cadastravel e scan que
-- enxerga o funil real.
--
-- 1) A semeadura original (20260416181418, linhas 59-65) esta registrada no
--    ledger, mas public.sla_policies tem 0 linhas hoje. Reaplicar aquele
--    arquivo nao refaz o seed (o ledger bloqueia), entao a semeadura e refeita
--    aqui, idempotente, agora incluindo 'pending' -- o status com mais negocios
--    em aberto e que nunca tinha politica.
--
-- 2) check_sla_violations comparava p.stage = s.stage e media o tempo por
--    s.updated_at. Nenhum dos dois serve: sales.stage esta NULL em toda a base
--    e sales.updated_at e artefato de escrita em massa (poucos instantes
--    distintos para centenas de linhas), o que gravava hours_in_stage sem
--    significado e deixava a faixa de aviso inalcancavel. Passa a ler estagio e
--    instante de entrada do ultimo public.deal_stage_history da venda, com
--    sales.stage/sales.status e sales.updated_at apenas como fallback -- a
--    mesma leitura que src/hooks/useDealSLAs.ts:86-88 ja faz no front.
--
-- 3) O ON CONFLICT da funcao era inerte: nao existia indice unico em
--    sla_violations, entao cada clique em "Escanear violacoes" duplicaria as
--    linhas abertas. O indice parcial abaixo fecha isso com no maximo uma
--    violacao aberta por venda/estagio, e a promocao de 'warning' para
--    'violated' passa a ser UPDATE da linha aberta em vez de linha nova.
--
-- 4) Com indice parcial em resolved_at IS NULL, resolver uma violacao a tirava
--    do indice e o scan seguinte a reinseria identica -- o botao "Resolver" nao
--    resolvia nada de forma duravel. A funcao passa a nao reabrir violacao cujo
--    resolved_at seja posterior a entrada no estagio atual.

-- ── 1) politicas ────────────────────────────────────────────────────────────
INSERT INTO public.sla_policies (stage, max_hours, warning_hours, description) VALUES
  ('lead',         72,  48, 'Lead novo deve ser contatado em ate 3 dias'),
  ('pending',      72,  48, 'Negocio em aberto sem avanco por mais de 3 dias'),
  ('prospecting', 120,  96, 'Prospeccao deve avancar em ate 5 dias'),
  ('qualified',   168, 120, 'Qualificado deve receber proposta em 1 semana'),
  ('proposal',    120,  72, 'Proposta deve ser respondida em 5 dias'),
  ('negotiation', 168, 120, 'Negociacao nao deve passar de 1 semana')
ON CONFLICT (stage) DO NOTHING;

-- ── 2) deduplicacao antes do indice unico ───────────────────────────────────
-- Hoje sla_violations esta vazia, entao este UPDATE e no-op; ele existe para a
-- migration nao falhar caso algum scan tenha rodado antes do apply.
WITH abertas_ranqueadas AS (
  SELECT id,
         row_number() OVER (
           PARTITION BY sale_id, stage
           ORDER BY detected_at DESC, id
         ) AS posicao
  FROM public.sla_violations
  WHERE resolved_at IS NULL
)
UPDATE public.sla_violations v
SET resolved_at = now(),
    status = 'resolved'
FROM abertas_ranqueadas r
WHERE v.id = r.id
  AND r.posicao > 1;

-- CREATE INDEX comum: CONCURRENTLY falha no apply-migration (AGENTS.md secao 7).
CREATE UNIQUE INDEX IF NOT EXISTS uq_sla_violations_abertas
  ON public.sla_violations (sale_id, stage)
  WHERE resolved_at IS NULL;

-- ── 3) avaliacao pelo estagio e pelo relogio certos ─────────────────────────
-- Assinatura, LANGUAGE, SECURITY DEFINER e search_path identicos a definicao
-- atual (20261027120000, linhas 124-165) para o hook useSLATracking.ts:88-94
-- continuar lendo processed/new_warnings/new_violations sem mudanca. O modo
-- DEFINER e preservado de proposito: a funcao escreve em sla_violations, cuja
-- RLS de escrita e restrita a admin/gestor.
CREATE OR REPLACE FUNCTION public.check_sla_violations()
RETURNS TABLE(processed INTEGER, new_warnings INTEGER, new_violations INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _row RECORD;
  _hours NUMERIC;
  _new_status TEXT;
  _processed INT := 0;
  _warnings INT := 0;
  _violations INT := 0;
BEGIN
  FOR _row IN
    SELECT s.id AS sale_id,
           COALESCE(hh.stage, s.stage, s.status) AS stage,
           COALESCE(hh.entered_at, s.updated_at) AS entered_at,
           p.id AS policy_id,
           p.max_hours,
           p.warning_hours
    FROM public.sales s
    LEFT JOIN LATERAL (
      SELECT h.stage, h.entered_at
      FROM public.deal_stage_history h
      WHERE h.sale_id = s.id
      ORDER BY h.entered_at DESC
      LIMIT 1
    ) hh ON true
    JOIN public.sla_policies p
      ON p.stage = COALESCE(hh.stage, s.stage, s.status)
     AND p.is_active = true
    WHERE s.status NOT IN ('completed', 'won', 'closed', 'lost', 'cancelled')
  LOOP
    _processed := _processed + 1;
    _hours := EXTRACT(EPOCH FROM (now() - _row.entered_at)) / 3600.0;

    IF _hours >= _row.max_hours THEN
      _new_status := 'violated';
    ELSIF _hours >= _row.warning_hours THEN
      _new_status := 'warning';
    ELSE
      CONTINUE;
    END IF;

    -- Violacao ja resolvida DEPOIS da entrada no estagio atual nao volta: e o
    -- que faz o botao "Resolver" da tela valer alguma coisa.
    IF EXISTS (
      SELECT 1
      FROM public.sla_violations v
      WHERE v.sale_id = _row.sale_id
        AND v.stage = _row.stage
        AND v.resolved_at IS NOT NULL
        AND v.resolved_at > _row.entered_at
    ) THEN
      CONTINUE;
    END IF;

    INSERT INTO public.sla_violations (sale_id, policy_id, stage, hours_in_stage, status)
    VALUES (_row.sale_id, _row.policy_id, _row.stage, _hours, _new_status)
    ON CONFLICT (sale_id, stage) WHERE resolved_at IS NULL
    DO UPDATE SET
      policy_id = EXCLUDED.policy_id,
      hours_in_stage = EXCLUDED.hours_in_stage,
      status = EXCLUDED.status;

    IF _new_status = 'warning' THEN _warnings := _warnings + 1;
    ELSE _violations := _violations + 1; END IF;
  END LOOP;

  RETURN QUERY SELECT _processed, _warnings, _violations;
END;
$$;
