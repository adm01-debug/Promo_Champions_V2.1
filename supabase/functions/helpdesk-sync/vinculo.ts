/**
 * Vínculo ticket → conta, e paginação dos provedores de helpdesk.
 *
 * POR QUE ISSO EXISTE
 *
 * O `index.ts` resolvia a conta assim:
 *
 * ```ts
 * if (!targetAccountId) {
 *   const { data: a } = await supabase.from("accounts").select("id").limit(1).maybeSingle();
 *   targetAccountId = a?.id ?? null;
 * }
 * ```
 *
 * E o único chamador — `src/components/customer-success/HelpdeskConnectorPanel.tsx:44`
 * — manda só `{ provider }`. Resultado: **todo ticket de todos os clientes era
 * gravado na primeira conta que o banco devolvesse**, sem erro nenhum. Dado
 * corrompido em silêncio, que é pior que falha visível: a tela da conta mostrava
 * tickets de outra empresa.
 *
 * A regra certa é o que o próprio ticket traz: o e-mail de quem abriu
 * (`requester_email`) resolve a conta por `account_contacts.email`. Ticket que
 * não resolve **não é gravado** — e a resposta diz quantos ficaram de fora e
 * quais e-mails, para quem configurou poder cadastrar o contato.
 *
 * Módulo puro (sem Deno, sem Supabase, sem fetch): o index.ts chama
 * `Deno.serve` no carregamento, então importá-lo num teste subiria um servidor.
 */

export interface TicketBruto {
  external_id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  requester_email: string | null;
  created_at: unknown;
  resolved_at: unknown;
}

export interface LinhaDeTicket extends Omit<TicketBruto, 'requester_email'> {
  account_id: string;
  source: string;
  requester_email: string | null;
}

export interface Vinculo {
  /** Linhas prontas para o upsert — todas com conta resolvida. */
  linhas: LinhaDeTicket[];
  /** Tickets sem conta: nunca gravados. */
  sem_conta: Array<{ external_id: string; requester_email: string | null }>;
}

/** Normaliza para casar com `account_contacts.email` sem depender de caixa. */
export function chaveDeEmail(email: string | null | undefined): string | null {
  const e = (email ?? '').trim().toLowerCase();
  return e.length > 0 ? e : null;
}

/** E-mails distintos dos tickets, para uma consulta só em account_contacts. */
export function emailsDosTickets(tickets: TicketBruto[]): string[] {
  const set = new Set<string>();
  for (const t of tickets) {
    const k = chaveDeEmail(t.requester_email);
    if (k) set.add(k);
  }
  return [...set];
}

/**
 * Decide a conta de cada ticket.
 *
 * `override` existe para o sync de uma conta só (a tela passa o account_id
 * explicitamente); quando vem, vale para todos os tickets daquela chamada.
 * Sem override, vale o e-mail do solicitante. Sem e-mail ou sem contato
 * cadastrado, o ticket fica de fora — nunca cai numa conta qualquer.
 */
export function resolverVinculo(
  tickets: TicketBruto[],
  mapaEmailConta: Map<string, string>,
  source: string,
  override?: string | null
): Vinculo {
  const linhas: LinhaDeTicket[] = [];
  const sem_conta: Vinculo['sem_conta'] = [];

  for (const t of tickets) {
    const chave = chaveDeEmail(t.requester_email);
    const conta = override ?? (chave ? mapaEmailConta.get(chave) : undefined);
    if (!conta) {
      sem_conta.push({ external_id: t.external_id, requester_email: t.requester_email });
      continue;
    }
    linhas.push({
      account_id: conta,
      source,
      external_id: t.external_id,
      subject: t.subject,
      description: t.description,
      status: t.status,
      priority: t.priority,
      requester_email: t.requester_email,
      created_at: t.created_at,
      resolved_at: t.resolved_at,
    });
  }

  return { linhas, sem_conta };
}

export const TAMANHO_DA_PAGINA = 100;
export const MAX_PAGINAS = 10;

export interface ResultadoPaginado<T> {
  itens: T[];
  /** true = o teto de páginas foi atingido e pode ter sobrado ticket lá. */
  truncado: boolean;
  paginas: number;
}

/**
 * Percorre páginas até a página vir incompleta (fim) ou o teto bater.
 *
 * Antes desta mudança os três provedores pediam `per_page=50` numa única
 * requisição e só gravavam um `console.warn` quando a página vinha cheia — ou
 * seja, a partir do 51º ticket o sync simplesmente não via o resto, e isso
 * nunca aparecia na resposta. O teto continua existindo (dez páginas), mas
 * agora é devolvido em `truncado`, para quem chamou saber que faltou dado.
 *
 * `buscar(pagina)` recebe 1, 2, 3... e devolve os itens daquela página.
 */
export async function paginar<T>(
  buscar: (pagina: number) => Promise<T[]>,
  tamanhoDaPagina = TAMANHO_DA_PAGINA,
  maxPaginas = MAX_PAGINAS
): Promise<ResultadoPaginado<T>> {
  const itens: T[] = [];
  let pagina = 0;

  while (pagina < maxPaginas) {
    pagina += 1;
    const lote = await buscar(pagina);
    itens.push(...lote);
    if (lote.length < tamanhoDaPagina) {
      return { itens, truncado: false, paginas: pagina };
    }
  }

  return { itens, truncado: true, paginas: pagina };
}

/**
 * Percorre páginas por cursor (Intercom): `buscar(cursor)` devolve os itens e o
 * cursor seguinte; cursor nulo encerra.
 */
export async function paginarPorCursor<T>(
  buscar: (cursor: string | null) => Promise<{ itens: T[]; proximo: string | null }>,
  maxPaginas = MAX_PAGINAS
): Promise<ResultadoPaginado<T>> {
  const itens: T[] = [];
  let cursor: string | null = null;
  let pagina = 0;

  while (pagina < maxPaginas) {
    pagina += 1;
    const { itens: lote, proximo } = await buscar(cursor);
    itens.push(...lote);
    if (!proximo) return { itens, truncado: false, paginas: pagina };
    cursor = proximo;
  }

  return { itens, truncado: true, paginas: pagina };
}

export type Provider = "zendesk" | "intercom" | "freshdesk";

const CREDENCIAIS: Record<Provider, string[]> = {
  zendesk: ["ZENDESK_DOMAIN", "ZENDESK_EMAIL", "ZENDESK_API_TOKEN"],
  intercom: ["INTERCOM_ACCESS_TOKEN"],
  freshdesk: ["FRESHDESK_DOMAIN", "FRESHDESK_API_KEY"],
};

export function ehProvider(valor: unknown): valor is Provider {
  return typeof valor === "string" && Object.hasOwn(CREDENCIAIS, valor);
}

/** Provedores com todas as credenciais. A rotina diaria sincroniza estes; sem nenhum, nao ha o que fazer. */
export function provedoresConfigurados(ler: (nome: string) => string | undefined): Provider[] {
  return (Object.keys(CREDENCIAIS) as Provider[]).filter((p) => CREDENCIAIS[p].every((nome) => ler(nome)));
}
