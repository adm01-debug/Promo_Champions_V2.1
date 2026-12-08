
-- pre-migration: SELECT CASE WHEN position(E'ON CONFLICT (sale_id, salesperson_id) DO NOTHING' in pg_get_functiondef('private.handle_sale_commissions()'::regprocedure)) > 0 THEN 1 ELSE 0 END
-- Etapa 239 do docs/qa/04-PLANO.md: o ciclo de reabertura de venda.
-- Achado A-02: `completed -> closed -> negotiation -> completed` e permitido pela
-- maquina de estados (20261001213000:28-29), mas o trigger de comissao fazia
-- INSERT sem ON CONFLICT contra UNIQUE(sale_id, salesperson_id) — o segundo
-- fechamento abortava o UPDATE de `sales` e o vendedor ficava sem comissao.
-- Somente leitura: prova pela definicao da funcao, nao mexendo em dado.
DO $t$
DECLARE
  v_def text;
BEGIN
  SELECT pg_get_functiondef('private.handle_sale_commissions()'::regprocedure) INTO v_def;

  IF position('ON CONFLICT (sale_id, salesperson_id) DO NOTHING' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_sem_on_conflict_reabertura_da_venda_trava';
  END IF;

  -- Reabertura precisa recalcular a comissao ainda nao paga.
  IF position('UPDATE public.commissions' in v_def) = 0 THEN
    RAISE EXCEPTION 'comissao_nao_recalcula_na_reabertura';
  END IF;

  -- Comissao paga e cancelada sao intocaveis: o filtro de status e a garantia.
  IF position('status IN (''pending'', ''approved'')' in v_def) = 0 THEN
    RAISE EXCEPTION 'reabertura_sobrescreveria_comissao_paga_ou_cancelada';
  END IF;

  -- A UNIQUE que causava o 23505 continua sendo a chave do ON CONFLICT.
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.commissions'::regclass
      AND conname = 'commissions_sale_salesperson_key'
  ) THEN
    RAISE EXCEPTION 'unique_de_comissao_por_vendedor_sumiu';
  END IF;
END
$t$;