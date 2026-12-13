/**
 * Status oficial do orçamento é do Champions (decisão do dono, 13/12/2026).
 *
 * O Promo Gifts/V4 guarda uma cópia do orçamento para o vendedor, mas
 * aprovação, recusa e conversão em pedido só valem registradas no CRM. A
 * mesma regra vive no banco, em `sync_quote_from_webhook`
 * (migration 20261219630000); aqui ela cobre o fluxo V4 legado, que grava
 * `quotes` direto pela edge.
 */

/** Status que a sincronização externa não pode gravar. */
export const STATUS_OFICIAIS_CHAMPIONS = [
  "approved",
  "accepted",
  "won",
  "rejected",
  "converted",
] as const;

/**
 * Status do Champions que a sincronização não altera mais. `rejected` fica
 * de fora: o vendedor pode revisar e reenviar a proposta pelo Gifts.
 */
export const STATUS_TRAVADOS_CHAMPIONS = [
  "approved",
  "accepted",
  "won",
  "converted",
] as const;

function normaliza(status: unknown): string | null {
  return typeof status === "string" ? status.trim().toLowerCase() : null;
}

/**
 * Decide o `status` que a linha sincronizada pode gravar.
 *
 * - `undefined`: não mexer no status (remover a chave do UPDATE).
 * - string: status a gravar.
 */
export function statusPermitidoNaSincronizacao(
  statusRecebido: unknown,
  statusAtual: string | null | undefined,
  existe: boolean,
): string | undefined {
  const recebido = normaliza(statusRecebido);
  if (recebido === null) return existe ? undefined : (statusRecebido as string | undefined);
  const oficial = (STATUS_OFICIAIS_CHAMPIONS as readonly string[]).includes(recebido);
  if (!existe) return oficial ? "sent" : (statusRecebido as string);
  const atual = normaliza(statusAtual);
  if (oficial) return undefined;
  if (atual !== null && (STATUS_TRAVADOS_CHAMPIONS as readonly string[]).includes(atual)) {
    return undefined;
  }
  return statusRecebido as string;
}
