-- Matriz de transição de status de comissão — onde se decide se alguém pode
-- ser pago duas vezes. Não altera estado; qualquer divergência aborta.
--
-- `is_valid_status_transition` é FAIL-OPEN: status de origem sem nenhuma linha
-- em `status_transitions` libera todos os destinos. Logo esquecer de cadastrar
-- um estado terminal não dá erro nenhum — só abre o cofre em silêncio. Este
-- arquivo trava a matriz inteira, 4x4, incluindo o que deve ser RECUSADO.
DO $$
DECLARE
  v_proibidas text[] := ARRAY[
    -- comissão paga não volta para a fila (seria pagar de novo)
    'paid->pending', 'paid->approved',
    -- cancelada não vira paga sem passar por aprovação
    'cancelled->approved', 'cancelled->paid',
    -- pending não pula a aprovação
    'pending->paid',
    -- approved não volta para pending
    'approved->pending'
  ];
  v_permitidas text[] := ARRAY[
    'pending->approved', 'pending->cancelled',
    'approved->paid', 'approved->cancelled',
    'paid->cancelled',
    'cancelled->pending'
  ];
  v_par text;
  v_de text;
  v_para text;
BEGIN
  FOREACH v_par IN ARRAY v_proibidas LOOP
    v_de := split_part(v_par, '->', 1);
    v_para := split_part(v_par, '->', 2);
    IF public.is_valid_status_transition('commissions', v_de, v_para) THEN
      RAISE EXCEPTION 'transicao_de_comissao_deveria_ser_proibida_%', v_par;
    END IF;
  END LOOP;

  FOREACH v_par IN ARRAY v_permitidas LOOP
    v_de := split_part(v_par, '->', 1);
    v_para := split_part(v_par, '->', 2);
    IF NOT public.is_valid_status_transition('commissions', v_de, v_para) THEN
      RAISE EXCEPTION 'transicao_de_comissao_deveria_ser_permitida_%', v_par;
    END IF;
  END LOOP;

  -- Guarda contra o fail-open voltar: os 4 status precisam ter regra própria.
  IF (
    SELECT count(DISTINCT status_origem)
      FROM public.status_transitions
     WHERE entity = 'commissions'
       AND status_origem IN ('pending', 'approved', 'paid', 'cancelled')
  ) <> 4 THEN
    RAISE EXCEPTION 'status_de_comissao_sem_regra_cadastrada_voltou_ao_fail_open';
  END IF;
END $$;
