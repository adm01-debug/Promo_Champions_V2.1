/**
 * Assunto do e-mail de envio da proposta (RN-24, fase 1).
 *
 * O código `[ORC-<quote_number>]` no assunto é o que casa a resposta do
 * cliente com o orçamento: o cliente responde para o vendedor, o assunto volta
 * como "RE: ... [ORC-...]" e o Fuxico (fase 2) ou o vendedor (upload manual)
 * acham o orçamento por ele. Sem `quote_number`, usa os 8 primeiros caracteres
 * do id do orçamento.
 */

/** Acha o código em um assunto de resposta ("RE: Sua proposta X [ORC-X]"). */
export const REGEX_CODIGO_ORCAMENTO = /\[ORC-([^\]\s]+)\]/i;

export function codigoDoOrcamento(quoteNumber: string | null | undefined, quoteId: string): string {
  const base = (quoteNumber ?? "").trim() || quoteId.slice(0, 8);
  return `[ORC-${base}]`;
}

export function assuntoDaProposta(quoteNumber: string | null | undefined, quoteId: string): string {
  const numero = (quoteNumber ?? "").trim();
  const codigo = codigoDoOrcamento(numero, quoteId);
  return numero ? `Sua proposta ${numero} ${codigo}` : `Sua proposta ${codigo}`;
}
