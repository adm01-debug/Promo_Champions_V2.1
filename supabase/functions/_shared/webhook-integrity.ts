/**
 * Regras puras de integridade para callbacks de provedores.
 *
 * Não há deduplicação persistente neste módulo: ela depende de uma chave única
 * ou RPC transacional que ainda precisa ser reconciliada entre os bancos.
 */

export type NormalizedMessageStatus = "sent" | "delivered" | "read" | "failed";
type PersistedMessageStatus = "queued" | NormalizedMessageStatus;

const PREVIOUS_STATUSES: Record<
  NormalizedMessageStatus,
  readonly PersistedMessageStatus[]
> = {
  sent: ["queued"],
  delivered: ["queued", "sent"],
  read: ["queued", "sent", "delivered"],
  failed: ["queued", "sent"],
};

/**
 * Estados que podem avançar para o status recebido. A lista é usada como
 * predicado no UPDATE, portanto a transição e a decisão de engajamento ficam
 * na mesma operação atômica do Postgres.
 */
export function previousStatusesFor(
  next: NormalizedMessageStatus,
): string[] {
  return [...PREVIOUS_STATUSES[next]];
}

export function canAdvanceMessageStatus(
  current: string | null | undefined,
  next: NormalizedMessageStatus,
): boolean {
  return current !== null && current !== undefined &&
    PREVIOUS_STATUSES[next].includes(current as PersistedMessageStatus);
}

export type InboundEmailProvider = "resend" | "sendgrid" | "generic";
export type InboundEventType =
  | "reply"
  | "bounce"
  | "complaint"
  | "unsubscribe"
  | "open"
  | "click"
  | "other";
export type InboundEmailPayload =
  | Record<string, unknown>
  | Array<Record<string, unknown>>;

export interface ParsedInboundEmailEvent {
  provider: InboundEmailProvider;
  messageId: string | null;
  fromEmail: string | null;
  subject: string | null;
  receivedAt: string;
  eventType: InboundEventType;
  payload: Record<string, unknown>;
  /**
   * Destinatário do e-mail. Em RESPOSTA o endereço que importa é o remetente
   * (fromEmail); em bounce/reclamação/descadastro do provedor e em telemetria
   * de abertura e clique é o contrário — `data.from` do Resend somos NÓS, e
   * quem deu bounce, reclamou, abriu ou clicou é quem recebeu. Resend manda
   * `data.to` (lista), SendGrid manda `email`. Para escolher entre os dois por
   * tipo de evento e provedor, use `contactEmailForEvent`.
   */
  recipientEmail: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function normalizeEventType(value: unknown): InboundEventType {
  const type = asString(value)?.toLowerCase() ?? "";
  if (type.includes("bounce")) return "bounce";
  if (type.includes("complain") || type === "spamreport") return "complaint";
  if (type.includes("unsubscribe")) return "unsubscribe";
  if (type.includes("click")) return "click";
  if (type.includes("open")) return "open";
  if (
    type.includes("reply") || type.includes("received") || type === "inbound"
  ) {
    return "reply";
  }
  return "other";
}

function unixTimestampToIso(value: unknown, now: () => string): string {
  const numeric = typeof value === "number" || typeof value === "string"
    ? Number(value)
    : Number.NaN;
  if (!Number.isFinite(numeric) || numeric <= 0) return now();
  const date = new Date(numeric * 1000);
  return Number.isNaN(date.getTime()) ? now() : date.toISOString();
}

function extractEmail(value: unknown): string | null {
  const raw = asString(value);
  return raw ? raw.replace(/.*<([^>]+)>.*/, "$1") : null;
}

function extractFirstEmail(value: unknown): string | null {
  if (!Array.isArray(value)) return extractEmail(value);
  for (const item of value) {
    const found = extractEmail(item);
    if (found) return found;
  }
  return null;
}

function parseResendEvent(
  payload: Record<string, unknown>,
  now: () => string,
): ParsedInboundEmailEvent {
  const data = isRecord(payload.data) ? payload.data : {};
  return {
    provider: "resend",
    messageId: asString(data.email_id) ?? asString(data.id),
    fromEmail: extractEmail(data.from),
    subject: asString(data.subject),
    receivedAt: asString(data.created_at) ?? now(),
    eventType: normalizeEventType(payload.type),
    payload,
    recipientEmail: extractFirstEmail(data.to) ?? extractEmail(data.email),
  };
}

function parseSendGridEvent(
  payload: Record<string, unknown>,
  now: () => string,
): ParsedInboundEmailEvent {
  return {
    provider: "sendgrid",
    messageId: asString(payload.sg_message_id),
    fromEmail: extractEmail(payload.email),
    subject: asString(payload.subject),
    receivedAt: payload.timestamp === undefined
      ? now()
      : unixTimestampToIso(payload.timestamp, now),
    eventType: normalizeEventType(payload.event),
    payload,
    recipientEmail: extractEmail(payload.email),
  };
}

function parseGenericEvent(
  payload: Record<string, unknown>,
  now: () => string,
): ParsedInboundEmailEvent {
  return {
    provider: "generic",
    messageId: asString(payload.message_id),
    fromEmail: extractEmail(payload.from),
    subject: asString(payload.subject),
    receivedAt: asString(payload.received_at) ?? now(),
    eventType: normalizeEventType(payload.event_type),
    payload,
    recipientEmail: extractFirstEmail(payload.to) ?? extractEmail(payload.recipient),
  };
}

/**
 * Converte o corpo já autenticado em eventos individuais. Um lote SendGrid é
 * preservado integralmente: cada objeto assinado se torna uma operação visível.
 */
export function parseInboundEmailEvents(
  payload: InboundEmailPayload,
  provider: InboundEmailProvider,
  now: () => string = () => new Date().toISOString(),
): ParsedInboundEmailEvent[] {
  if (provider === "resend") {
    return isRecord(payload) ? [parseResendEvent(payload, now)] : [];
  }

  if (provider === "sendgrid") {
    const batch = Array.isArray(payload) ? payload : [payload];
    if (batch.length === 0 || batch.some((event) => !isRecord(event))) {
      return [];
    }
    return batch.map((event) => parseSendGridEvent(event, now));
  }

  return isRecord(payload) ? [parseGenericEvent(payload, now)] : [];
}

const ENROLLMENT_AFFECTING: ReadonlySet<InboundEventType> = new Set([
  "reply",
  "bounce",
  "complaint",
  "unsubscribe",
]);

/**
 * Eventos de telemetria ainda são registrados, mas não pausam uma cadência.
 * A lista é explícita: abertura e clique são engajamento positivo e pausar a
 * sequência por causa deles seria o oposto do efeito desejado.
 */
export function shouldMatchAndPauseEnrollment(
  eventType: InboundEventType,
): boolean {
  return ENROLLMENT_AFFECTING.has(eventType);
}

/** Abertura e clique: telemetria por mensagem, não evento terminal de inscrição. */
export function isEmailTelemetryEvent(
  eventType: InboundEventType,
): eventType is "open" | "click" {
  return eventType === "open" || eventType === "click";
}

/**
 * Endereço DO CONTATO para o evento, que é o único que pode entrar na lista de
 * opt-out ou casar uma inscrição.
 *
 * - resposta: quem escreveu é o contato, então é `fromEmail`;
 * - provedor 'generic': o contrato interno carrega o contato em `from` em
 *   qualquer tipo de evento (ver parseGenericEvent e o teste do spamreport
 *   genérico), então também é `fromEmail`;
 * - resend/sendgrid em bounce, reclamação, descadastro ou telemetria: o
 *   contato é quem RECEBEU. `data.from` do Resend é o NOSSO remetente — usar
 *   `fromEmail` aqui põe o nosso próprio endereço na lista de opt-out e deixa
 *   o endereço que deu bounce recebendo e-mail para sempre.
 *
 * Limite conhecido, hoje inofensivo: em bounce do Resend o contato sai do
 * PRIMEIRO endereço de `data.to`, que é a lista original da mensagem, não
 * necessariamente o endereço que deu bounce. Todo envio nosso é de um
 * destinatário só (`send-transactional-email/index.ts` manda `to: [payload.to]`),
 * então o primeiro é o único. Um envio futuro com 2+ destinatários suprimiria o
 * contato errado — nesse dia, preferir o endereço que o próprio evento de bounce
 * carrega.
 *
 * Devolve null quando o candidato não parece endereço (`data.to` pode vir como
 * "Cliente X" ou "undisclosed-recipients:;", e `recipientEmail` não passa pelo
 * contrato de validação). Null é falha segura: o chamador registra em log e não
 * suprime ninguém, em vez de a RPC levantar invalid_email e virar 500 em loop
 * de reentrega.
 */
export function contactEmailForEvent(
  event: ParsedInboundEmailEvent,
): string | null {
  const candidato = event.eventType === "reply" || event.provider === "generic"
    ? event.fromEmail
    : event.recipientEmail;
  return candidato && candidato.includes("@") ? candidato : null;
}
