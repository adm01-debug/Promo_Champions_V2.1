/**
 * Motivo obrigatório ao rejeitar orçamento (cartão RB-042).
 *
 * Até aqui o botão "Rejeitar" do cartão de orçamento mudava o status direto e
 * `quotes.rejection_reason` (texto livre, `20260224122543_….sql:15`) ficava em
 * branco: 43 de 43 orçamentos rejeitados medidos em 02/12/2026 não diziam por
 * quê. Agora a rejeição só passa com um motivo da lista do dono — a mesma da
 * perda no `/pipeline` (Valor, Prazo, Atendimento, Desistiu da compra).
 *
 * Puro, para ter teste próprio; `useUpdateQuoteStatus` recusa a gravação com
 * `MOTIVO_OBRIGATORIO` quando isto falha, então nenhuma tela rejeita sem motivo.
 */
import { ehMotivoDePerda } from '@/components/pipeline/motivoDePerda';

export const MOTIVO_OBRIGATORIO = 'MOTIVO_OBRIGATORIO';

export function rejeicaoValida(
  status: string,
  rejectionReason: string | null | undefined
): boolean {
  return status !== 'rejected' || ehMotivoDePerda((rejectionReason ?? '').trim());
}
