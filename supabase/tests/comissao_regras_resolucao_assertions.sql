-- Etapa 146 do docs/qa/04-PLANO.md — casos de contrato da comissao.
-- Achado A-147: o calculo de comissao nao tinha nenhum teste.
--
-- A suite de reabertura (comissao_reabertura_venda_assertions.sql) cobre o
-- refechamento. Aqui ficam os tres casos que faltavam, provados pela definicao
-- de private.handle_sale_commissions() — a suite e somente leitura, como as
-- demais: nao insere venda nem comissao em banco de producao.
DO $t$
DECLARE
  v_def text;
  v_rule_def text;
BEGIN
  SELECT pg_get_functiondef('private.handle_sale_commissions()'::regprocedure) INTO v_def;

  -- Caso 1: com regra casando, o percentual vem de commission_rules.
  -- A resolucao saiu de "FROM public.commission_rules" e virou
  -- private.fn_commission_rule_for(...) na etapa 120, para a taxa do vendedor
  -- vencer as regras genericas. O contrato e o mesmo: a comissao tem que sair
  -- de uma regra, nunca de um percentual escrito na mao.
  IF position('fn_commission_rule_for' in v_def) = 0
     OR position('v_rule_percentage' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_ignora_commission_rules';
  END IF;

  -- Caso 1 (prioridade e faixa): a ordenacao e o filtro por faixa vivem em
  -- private.fn_commission_rule_for desde a etapa 120 -- a funcao do gatilho so
  -- chama o resolvedor. Conferir no v_def do gatilho passaria a testar o vazio.
  SELECT pg_get_functiondef('private.fn_commission_rule_for(uuid,text,numeric,date)'::regprocedure)
    INTO v_rule_def;
  IF position('(r.salesperson_id = p_salesperson_id) DESC' in v_rule_def) = 0
     OR position('(r.category IS NOT NULL) DESC' in v_rule_def) = 0
     OR position('r.priority DESC' in v_rule_def) = 0 THEN
    RAISE EXCEPTION 'comissao_perdeu_prioridade_da_regra';
  END IF;
  IF position('min_amount' in v_rule_def) = 0 OR position('max_amount' in v_rule_def) = 0 THEN
    RAISE EXCEPTION 'comissao_ignora_faixa_de_valor_da_regra';
  END IF;

  -- Caso 2: sem regra casando, o fallback de 5% continua de pe.
  IF position('v_rule_percentage := 5.0' in v_def) = 0
     OR position('v_sdr_rule_percentage := 5.0' in v_def) = 0 THEN
    RAISE EXCEPTION 'fallback_de_5_por_cento_do_closer_ou_do_sdr_sumiu';
  END IF;

  -- Caso 4: na ativacao com SDR diferente do closer, saem duas linhas e a do
  -- SDR usa a regra resolvida para o SDR, nao a do closer.
  IF position('NEW.sdr_id != v_target_closer_id' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_do_sdr_nao_e_separada_do_closer';
  END IF;
  -- A regra do SDR e resolvida passando NEW.sdr_id para o resolvedor (a
  -- ordenacao por salesperson_id fica dentro de fn_commission_rule_for).
  IF position('NEW.sdr_id, NEW.category, NEW.amount' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_do_sdr_usa_regra_do_closer';
  END IF;
  IF position('NEW.sdr_id, v_sdr_rule_id' in v_def) = 0 THEN
    RAISE EXCEPTION 'segunda_linha_de_comissao_do_sdr_sumiu';
  END IF;

  -- Caso 4 (guarda): a segunda linha so existe na ativacao.
  IF position('IF v_is_activation AND NEW.sdr_id IS NOT NULL' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_do_sdr_deixou_de_ser_so_na_ativacao';
  END IF;

  -- A comissao grava o valor ja calculado; a tela soma essa coluna
  -- (src/lib/comissoesTotais.ts) e nao recalcula percentual.
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commissions'
      AND column_name = 'commission_amount'
  ) THEN
    RAISE EXCEPTION 'coluna_commission_amount_sumiu';
  END IF;
END;
$t$;
