// Conjuntos canônicos de sales.status para edge functions — espelho de
// src/constants/index.ts (WON_SALE_STATUSES/LOST_SALE_STATUSES) e do CHECK
// sales_status_check (migration 20260224142333): domínio completo =
// ('completed','pending','cancelled','lead','qualified','proposal',
//  'negotiation','closed','prospecting','won','lost').
//
// "Ganha" = 'completed' (entrada manual) + aliases do sync Bitrix24
// ('won','closed'). Filtros devem usar SEMPRE o conjunto completo:
// `.eq('status','completed')` subconta receita/vitórias e vocabulário
// inexistente ('closed_won'/'closed_lost') não casa nenhuma linha — e um
// `.not('status','in',...)` ainda exclui silenciosamente linhas com status
// NULL (NOT IN sobre NULL avalia NULL). Usar `.in('status', OPEN_*)` que
// também exclui NULL, de forma explícita.

export const WON_SALE_STATUSES = ["completed", "won", "closed"] as const;
export const LOST_SALE_STATUSES = ["lost", "cancelled"] as const;
export const OPEN_SALE_STATUSES = [
  "lead",
  "prospecting",
  "qualified",
  "proposal",
  "negotiation",
  "pending",
] as const;

// Mesma lista de OPEN_SALE_STATUSES mais o legado "open" (fora do CHECK, mas
// ainda presente em linhas antigas). Use em filtro `.in("status", ...)` de
// consulta para não sumir com esses registros; para classificar um valor,
// use isOpenSaleStatus.
export const OPEN_SALE_STATUSES_QUERY = [
  ...OPEN_SALE_STATUSES,
  "open",
] as const;

// União de ganhas e perdidas: o que já foi decidido e não pertence ao
// pipeline. Existe para que nenhuma função reescreva a lista à mão num
// `.not("status","in",...)` e esqueça "closed" ou "cancelled".
export const DECIDED_SALE_STATUSES = [
  ...WON_SALE_STATUSES,
  ...LOST_SALE_STATUSES,
] as const;

export const isWonSaleStatus = (status: string | null | undefined): boolean =>
  !!status && (WON_SALE_STATUSES as readonly string[]).includes(status);

export const isLostSaleStatus = (status: string | null | undefined): boolean =>
  !!status && (LOST_SALE_STATUSES as readonly string[]).includes(status);

// "archived" não é ganho nem perdido, mas também saiu do pipeline.
export const isOpenSaleStatus = (status: string | null | undefined): boolean =>
  !!status &&
  status !== "archived" &&
  !isWonSaleStatus(status) &&
  !isLostSaleStatus(status);

export const isDecidedSaleStatus = (
  status: string | null | undefined,
): boolean => isWonSaleStatus(status) || isLostSaleStatus(status);
