-- Fecha o buraco de "comissão paga pode ser paga de novo".
--
-- PROBLEMA (medido em produção em 01/12/2026)
-- `transition_commission_status` valida a mudança de status chamando
-- `is_valid_status_transition('commissions', origem, destino)`. Essa função é
-- FAIL-OPEN por desenho: quando o status de origem não tem NENHUMA linha em
-- `status_transitions`, ela devolve true ("legacy passa: não temos semântica").
--
-- E `commissions` só tinha regra cadastrada para 2 dos 4 status:
--     pending   -> approved, cancelled
--     approved  -> cancelled, paid
--     paid      -> (nenhuma linha)      => QUALQUER destino era aceito
--     cancelled -> (nenhuma linha)      => QUALQUER destino era aceito
--
-- Consequência: uma comissão JÁ PAGA podia voltar para `pending` ou
-- `approved` e entrar de novo na fila de aprovação/pagamento; e uma
-- `cancelled` podia ir direto para `paid`, sem passar por aprovação.
-- Exposição no momento da medição: 116 comissões pagas, R$ 32.396,94
-- (de 944 comissões / R$ 295.217,13 no total).
--
-- DECISÃO DE REGRA DE NEGÓCIO
-- Só os caminhos de correção legítimos ficam abertos:
--     paid      -> cancelled   (estorno de comissão já paga)
--     cancelled -> pending     (reabrir para nova análise)
-- Tudo mais a partir desses dois estados passa a ser recusado com
-- ERRCODE check_violation, como já acontece com pending e approved.
--
-- Fica BLOQUEADO a partir daqui: paid -> pending, paid -> approved,
-- cancelled -> approved, cancelled -> paid.
--
-- Idempotente: a PK é (entity, status_origem, status_destino).
INSERT INTO public.status_transitions (entity, status_origem, status_destino)
VALUES
  ('commissions', 'paid', 'cancelled'),
  ('commissions', 'cancelled', 'pending')
ON CONFLICT (entity, status_origem, status_destino) DO NOTHING;
