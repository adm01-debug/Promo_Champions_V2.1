/**
 * Constantes do sistema PROMO CHAMPIONS
 * Centraliza valores mágicos e configurações
 */

// ===== CACHE E PERFORMANCE =====

export const CACHE_TIMES = {
  STALE_TIME: 5 * 60 * 1000, // 5 minutos
  GC_TIME: 10 * 60 * 1000, // 10 minutos
  REFETCH_INTERVAL: 30 * 60 * 1000, // 30 minutos
} as const;

// ===== RATE LIMITING =====

// ===== VALIDAÇÃO =====

// ===== PAGINAÇÃO =====

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE: 1,
} as const;

// ===== STATUS =====

export const DEAL_STATUS = {
  DRAFT: 'draft',
  OPEN: 'open',
  WON: 'won',
  LOST: 'lost',
  CANCELLED: 'cancelled',
} as const;

/**
 * Vocabulário real de sales.status (espelha a constraint sales_status_check) +
 * 'open', valor legado fora do CHECK que ainda é consultado
 * (ex.: useFollowUpData). Coluna canônica: sales.status (texto);
 * deal_status é GENERATED derivado — ver migration 20261001220100.
 * 'archived' — Etapa 043 (04-PLANO.md) / migration 20261218003000: status
 * próprio da coluna "Arquivado" do quadro, fora de WON_SALE_STATUSES. Não é
 * sinônimo de 'closed' (esse continua alias de GANHO — ver WON_SALE_STATUSES).
 */
export type SaleStatus =
  | 'pending'
  | 'lead'
  | 'prospecting'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'completed'
  | 'won'
  | 'closed'
  | 'lost'
  | 'cancelled'
  | 'archived'
  | 'open';

export const SALE_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  qualified: 'Qualificada',
  proposal: 'Proposta',
  negotiation: 'Negociação',
  completed: 'Concluída',
  lost: 'Perdida',
};

// Sales considered successful/won. Manual entry uses "completed"; imports and
// older records write "won"/"closed". All three satisfy the sales_status_check
// constraint, so revenue/conversion logic must treat them uniformly. Single
// source of truth — see isWonSaleStatus / isOpenSaleStatus.
//
// Medido em produção (24/12/2026): as 86 vendas em 'closed' somam R$ 442.388,11,
// têm external_deal_id nulo e source orgânico/inbound/outbound/referral/event —
// são registros próprios, não resíduo de importação. Tirar 'closed' daqui faz
// essa receita desaparecer dos relatórios.
export const WON_SALE_STATUSES = ['completed', 'won', 'closed'] as const;
export const LOST_SALE_STATUSES = ['lost', 'cancelled'] as const;
// Pipeline aberto = domínio do CHECK menos WON/LOST (espelha
// _shared/sale-statuses.ts das edge functions). 'open' é legado fora do
// CHECK — isOpenSaleStatus o trata como aberto, mas a lista segue o CHECK.
export const OPEN_SALE_STATUSES = [
  'lead',
  'prospecting',
  'qualified',
  'proposal',
  'negotiation',
  'pending',
] as const;
// Mesma lista de OPEN_SALE_STATUSES mais o legado 'open' (fora do CHECK, mas
// ainda presente em linhas antigas). Use em filtros .in() de consulta, para
// não sumir com esses registros; para classificar um valor, use
// isOpenSaleStatus.
export const OPEN_SALE_STATUSES_QUERY = [...OPEN_SALE_STATUSES, 'open'] as const;
// Topo do funil: o que um SDR trata como prospect antes de virar proposta.
// 'pending' e 'prospecting' entram porque são estágios de prospecção reais —
// filtrar só ['lead','qualified'] fazia o prospect sumir da tela do SDR.
export const PROSPECT_SALE_STATUSES = [
  'lead',
  'pending',
  'qualified',
  'prospecting',
] as const;

export const isWonSaleStatus = (status?: string | null): boolean =>
  !!status && (WON_SALE_STATUSES as readonly string[]).includes(status);

export const isLostSaleStatus = (status?: string | null): boolean =>
  !!status && (LOST_SALE_STATUSES as readonly string[]).includes(status);

// 'archived' não é ganho nem perdido, mas também saiu do pipeline.
export const isOpenSaleStatus = (status?: string | null): boolean =>
  !!status &&
  status !== 'archived' &&
  !isWonSaleStatus(status) &&
  !isLostSaleStatus(status);

// Subconjunto rotulado de sales.status (espelha as chaves de SALE_STATUS_LABELS).
// O domínio completo da coluna é o tipo SaleStatus acima — use os helpers
// isWonSaleStatus/isLostSaleStatus/isOpenSaleStatus para agrupamentos.
export const SALE_STATUS = {
  PENDING: 'pending',
  QUALIFIED: 'qualified',
  PROPOSAL: 'proposal',
  NEGOTIATION: 'negotiation',
  COMPLETED: 'completed',
  LOST: 'lost',
  CANCELLED: 'cancelled',
} as const;

// Domínio `outcome` das tabelas win_loss_* (espelha o check constraint do
// banco — apenas 'won'/'lost'). Centraliza as comparações de resultado.
export const WIN_LOSS_OUTCOME = {
  WON: 'won',
  LOST: 'lost',
} as const;

export const ACTIVITY_TYPE = {
  CALL: 'call',
  EMAIL: 'email',
  MEETING: 'meeting',
  TASK: 'task',
  NOTE: 'note',
} as const;

// ===== TIMEOUTS =====

// ===== MENSAGENS =====

export const ERROR_MESSAGES = {
  GENERIC: 'Ocorreu um erro. Tente novamente.',
  NETWORK: 'Erro de conexão. Verifique sua internet.',
  UNAUTHORIZED: 'Você não tem permissão para esta ação.',
  NOT_FOUND: 'Registro não encontrado.',
  VALIDATION: 'Dados inválidos. Verifique e tente novamente.',
} as const;

// ===== TIPOS AUXILIARES =====

export type DealStatus = SaleStatus | (typeof DEAL_STATUS)[keyof typeof DEAL_STATUS];
export type ActivityType = (typeof ACTIVITY_TYPE)[keyof typeof ACTIVITY_TYPE];
