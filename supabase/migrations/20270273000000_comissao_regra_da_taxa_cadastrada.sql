-- Etapa 100 / comissao: o percentual de cada vendedor ja esta cadastrado em
-- `salespeople.commission_rate`, mas `private.fn_commission_rule_for` so olha
-- `salesperson_commission_configs` (override do mes) e `commission_rules` — as
-- duas estavam VAZIAS em producao (medido em 2026-12-24: 0 e 0 linhas).
--
-- Efeito medido antes desta migration: toda comissao caia no percentual de
-- reserva de 5% e nascia `needs_review = true` com o motivo
-- "Sem regra de comissao ativa que case com esta venda". Eram 781 provisoes de
-- R$ 254.187,69 sem virar firme, entre elas as 42 da Leticia: R$ 1.070.650,00
-- de venda fechada (`status = 'won'`) com comissao de R$ 53.532,50 a 5% quando
-- o cadastro dela diz 8% — R$ 32.119,50 a menos que o devido.
--
-- Esta migration NAO inventa percentual nem reescreve historico: ela materializa
-- em `commission_rules` exatamente a taxa que o dono ja cadastrou em
-- `salespeople.commission_rate`, uma regra por vendedor. A precedencia de
-- `fn_commission_rule_for` (vendedor > categoria > faixa > prioridade) fica
-- intacta: a regra do vendedor vence a global, e uma futura regra de categoria
-- continua tendo precedencia sobre a global por causa do `category IS NOT NULL`.
--
-- Vendedores de demonstracao, E2E e QA ficam fora: eles nao produzem venda real
-- e criar regra para eles mascararia justamente a falta de cadastro.

INSERT INTO public.commission_rules (name, description, salesperson_id, percentage, priority, is_active)
SELECT
  'Taxa cadastrada do vendedor: ' || s.name,
  'Gerada da coluna salespeople.commission_rate em 2026-12-24 (migration 20270273000000). '
  || 'Se a taxa do vendedor mudar, atualize esta regra ou cadastre uma regra por categoria.',
  s.id,
  s.commission_rate,
  100,
  true
FROM public.salespeople s
WHERE s.is_active
  AND s.commission_rate > 0
  AND s.name NOT ILIKE '%Demo%'
  AND s.name NOT ILIKE '%Devin E2E%'
  AND s.name NOT ILIKE '%TESTE%'
  AND NOT EXISTS (
    SELECT 1 FROM public.commission_rules r
    WHERE r.salesperson_id = s.id AND r.is_active
  );

-- Falhar explicitamente e mais seguro que registrar uma migration sem efeito.
DO $$
DECLARE
  v_esperado integer;
  v_gravado  integer;
BEGIN
  SELECT count(*) INTO v_esperado
    FROM public.salespeople s
   WHERE s.is_active AND s.commission_rate > 0
     AND s.name NOT ILIKE '%Demo%'
     AND s.name NOT ILIKE '%Devin E2E%'
     AND s.name NOT ILIKE '%TESTE%';

  SELECT count(DISTINCT r.salesperson_id) INTO v_gravado
    FROM public.commission_rules r
   WHERE r.is_active AND r.salesperson_id IS NOT NULL;

  IF v_gravado < v_esperado THEN
    RAISE EXCEPTION 'commission_rules incompleto: % vendedores com taxa, % com regra ativa', v_esperado, v_gravado;
  END IF;
END;
$$;
