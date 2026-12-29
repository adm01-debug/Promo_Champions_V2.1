/**
 * Tradução do status de cotação do sistema externo para os status internos.
 *
 * Extraído de `index.ts` para ser testável sem subir o `Deno.serve`.
 *
 * Regra que vale a pena entender antes de mexer: **status desconhecido não tem
 * valor padrão**. O contrato do parceiro (`_shared/webhook-validator.ts:176`)
 * aceita `status` como texto livre, então um valor novo do outro lado entra sem
 * erro de validação. Se ele caísse num padrão permissivo, o efeito seria
 * silencioso e caro: `draft` vira `lead` na venda, e um dia esse default muda
 * para algo que o banco conta como ganho — receita, comissão e ranking inflados
 * sem ninguém ver o erro. Por isso `mapQuoteStatus` devolve `null` e quem chama
 * decide recusar o payload.
 */

/** Status de cotação que o Promo Gifts emite hoje. */
export const QUOTE_STATUS_MAP = {
  draft: "draft",
  sent: "sent",
  // Proposta pronta e ainda não enviada. Enviada é só `sent` (confirmado pelo Gifts em 27/12/2026).
  pending: "draft",
  approved: "approved",
  accepted: "approved",
  rejected: "rejected",
  declined: "rejected",
  expired: "expired",
  cancelled: "rejected",
} as const satisfies Record<string, string>;

export type InternalQuoteStatus = (typeof QUOTE_STATUS_MAP)[keyof typeof QUOTE_STATUS_MAP];

/**
 * Status de venda no pipeline, por status interno de cotação.
 *
 * `expired` vai para `cancelled` (perdida), igual ao trigger do banco
 * `sync_quote_to_sale_status`. Antes ia para `closed`, que é status de GANHO
 * (WON_SALE_STATUSES): um orçamento que chegasse do Gifts já vencido criava a
 * venda como ganha, e o trigger não corrige depois porque não mexe em venda
 * já em `closed`/`cancelled`. Receita, ranking e comissão inflados.
 */
export const PIPELINE_STATUS_MAP = {
  draft: "lead",
  sent: "proposal",
  approved: "won",
  rejected: "lost",
  expired: "cancelled",
} as const satisfies Record<InternalQuoteStatus, string>;

/** Lista dos status externos aceitos, para a mensagem de recusa. */
export const QUOTE_STATUS_VALIDOS: readonly string[] = Object.keys(QUOTE_STATUS_MAP);

/**
 * Converte o status externo. Devolve `null` para status desconhecido — nunca um
 * valor padrão.
 */
export function mapQuoteStatus(externalStatus: string): InternalQuoteStatus | null {
  if (typeof externalStatus !== "string") return null;
  const chave = externalStatus.trim().toLowerCase();
  return (QUOTE_STATUS_MAP as Record<string, InternalQuoteStatus>)[chave] ?? null;
}

/**
 * Converte o status interno para o do pipeline. Devolve `null` quando não há
 * mapeamento, em vez de cair em `lead`.
 */
export function mapToPipelineStatus(quoteStatus: string): string | null {
  return (PIPELINE_STATUS_MAP as Record<string, string>)[quoteStatus] ?? null;
}