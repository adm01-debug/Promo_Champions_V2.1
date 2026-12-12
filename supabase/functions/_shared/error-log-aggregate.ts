// ERROR-LOG-AGG — agrupamento e seleção de erros do front para alerta.
//
// A edge `error-log-alerter` lê `error_logs` (escrita por src/lib/errorTracking.ts)
// e precisa responder duas perguntas sem banco no meio:
//   1. quais erros são "o mesmo erro" repetido?  → fingerprintOf/aggregateErrors
//   2. quais merecem alerta neste tick?          → selectAlertable
//
// Por que normalizar a mensagem: `error_logs.message` carrega id de venda, uuid de
// proposta, número de orçamento. Sem trocar esses trechos por marcador, cada
// ocorrência vira um grupo de 1 e o limiar nunca dispara — o alerta existiria e
// seria inútil. O que sobra é o texto estável, que é o que identifica o defeito.
//
// Funções puras de propósito: o teste (`error-log-aggregate_test.ts`) roda em CI
// sem rede e sem Supabase.

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const LONG_NUMBER_RE = /\b\d{4,}\b/g;

export interface ErrorLogRow {
  message: string | null;
  severity: string | null;
  category: string | null;
  component: string | null;
  created_at: string;
}

export interface ErrorGroup {
  fingerprint: string;
  severity: string;
  category: string;
  component: string | null;
  sample: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
}

export interface AlertSelectionOptions {
  /** Ocorrências mínimas para o grupo virar alerta. */
  threshold: number;
  /** Severidades que alertam com uma única ocorrência. */
  alwaysAlertSeverities?: readonly string[];
  /** Teto de grupos por alerta — evita e-mail com 300 linhas. */
  maxGroups?: number;
}

export const DEFAULT_ALWAYS_ALERT = ["critical", "fatal"] as const;

/** Severidade que alerta com uma ocorrência só (`severity` no banco é text livre). */
export function isAlwaysAlertSeverity(severity: string | null): boolean {
  return severity != null && (DEFAULT_ALWAYS_ALERT as readonly string[]).includes(severity);
}

export function fingerprintOf(row: ErrorLogRow): string {
  const message = (row.message ?? "(sem mensagem)")
    .replace(UUID_RE, "<uuid>")
    .replace(LONG_NUMBER_RE, "<n>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return [row.severity ?? "unknown", row.category ?? "unknown", row.component ?? "-", message]
    .join("|");
}

export function aggregateErrors(rows: readonly ErrorLogRow[]): ErrorGroup[] {
  const groups = new Map<string, ErrorGroup>();
  for (const row of rows) {
    const fingerprint = fingerprintOf(row);
    const at = row.created_at;
    const current = groups.get(fingerprint);
    if (!current) {
      groups.set(fingerprint, {
        fingerprint,
        severity: row.severity ?? "unknown",
        category: row.category ?? "unknown",
        component: row.component,
        sample: (row.message ?? "(sem mensagem)").slice(0, 300),
        count: 1,
        firstSeen: at,
        lastSeen: at,
      });
      continue;
    }
    current.count += 1;
    if (at < current.firstSeen) current.firstSeen = at;
    if (at > current.lastSeen) current.lastSeen = at;
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

export function selectAlertable(
  groups: readonly ErrorGroup[],
  options: AlertSelectionOptions,
): ErrorGroup[] {
  const always = options.alwaysAlertSeverities ?? DEFAULT_ALWAYS_ALERT;
  const maxGroups = options.maxGroups ?? 10;
  return groups
    .filter((g) => g.count >= options.threshold || always.includes(g.severity))
    .slice(0, maxGroups);
}

/** Chave de dedupe: mesmo grupo não alerta duas vezes dentro da janela. */
export function dedupeKey(fingerprint: string): string {
  return `error-log:${fingerprint}`;
}