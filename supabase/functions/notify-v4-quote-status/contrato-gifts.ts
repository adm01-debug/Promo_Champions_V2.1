// Monta o corpo do callback no contrato que o Promo Gifts valida.
//
// Fonte do contrato (receptor): Promo_Gifts_V4
//   supabase/functions/receive-crm-callback/index.ts:52-82
//   (ALLOWED_EVENT_TYPES + CallbackSchema, zod 3).
// O receptor recusa com 400 qualquer corpo fora dele — era o caso do payload
// cru da fila (new_status/total/updated_at), ver a migration
// 20261219730000_callback_v4_status_completos_para_o_gifts.sql.
//
// Mapeamento de status do Champions (quotes.status) para event_type do Gifts:
//   approved | accepted | won -> approved   (aprovação só existe no Champions, RN-24)
//   rejected                  -> rejected
//   expired                   -> expired
//   sent                      -> sent_to_client
//   converted                 -> order_created (pedido criado em fn_convert_quote_to_sale)
// Qualquer outro status (draft etc.) não tem evento no Gifts: não é enviado.

export const GIFTS_EVENT_TYPES = [
  "approved",
  "rejected",
  "order_created",
  "sent_to_client",
  "expired",
] as const;
export type GiftsEventType = (typeof GIFTS_EVENT_TYPES)[number];

const STATUS_PARA_EVENTO: Record<string, GiftsEventType> = {
  approved: "approved",
  accepted: "approved",
  won: "approved",
  rejected: "rejected",
  expired: "expired",
  sent: "sent_to_client",
  converted: "order_created",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ItemFila {
  external_quote_id: string | null;
  event_type: string | null;
  payload: Record<string, unknown> | null;
}

export interface CorpoCallbackGifts {
  external_quote_id: string;
  crm_quote_id?: string;
  event_type: GiftsEventType;
  status?: string;
  occurred_at: string;
  payload: {
    order_id?: string;
    order_number?: string;
    rejection_reason?: string;
    approved_by?: string;
    total_value?: number;
  };
}

export type ResultadoMontagem =
  | { ok: true; corpo: CorpoCallbackGifts }
  | { ok: false; motivo: string };

function texto(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
}

function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

function isEventoGifts(v: unknown): v is GiftsEventType {
  return typeof v === "string" &&
    (GIFTS_EVENT_TYPES as readonly string[]).includes(v);
}

/** ISO 8601 em UTC ("...Z"), aceito por z.string().datetime({ offset: true }). */
function instanteIso(v: unknown): string | undefined {
  if (typeof v !== "string" || v.trim() === "") return undefined;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

function numeroFinito(v: unknown): number | undefined {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

/**
 * Converte uma linha de v4_callback_dead_letters no corpo do contrato do Gifts.
 * Falha (ok:false) é definitiva: o corpo nunca seria aceito, então não se
 * gasta tentativa HTTP com ele.
 */
export function montarCallbackGifts(item: ItemFila): ResultadoMontagem {
  const p = item.payload ?? {};

  const externalId = texto(item.external_quote_id) ??
    texto(p.external_quote_id);
  if (!isUuid(externalId)) {
    return { ok: false, motivo: "external_quote_id_nao_e_uuid" };
  }

  const status = texto(p.new_status) ?? texto(p.status);
  let evento: GiftsEventType | undefined;
  if (isEventoGifts(item.event_type)) evento = item.event_type;
  else if (status) evento = STATUS_PARA_EVENTO[status];
  if (!evento) {
    return {
      ok: false,
      motivo: `status_sem_evento_no_gifts:${status ?? "ausente"}`,
    };
  }

  const occurredAt = instanteIso(p.occurred_at) ?? instanteIso(p.updated_at);
  if (!occurredAt) {
    return { ok: false, motivo: "occurred_at_ausente_ou_invalido" };
  }

  const extra: CorpoCallbackGifts["payload"] = {};
  const total = numeroFinito(p.total_value ?? p.total);
  if (total !== undefined) extra.total_value = total;
  if (isUuid(p.order_id)) extra.order_id = p.order_id;
  const orderNumber = texto(p.order_number);
  if (orderNumber) extra.order_number = orderNumber.slice(0, 64);
  const motivoRecusa = texto(p.rejection_reason);
  if (motivoRecusa) extra.rejection_reason = motivoRecusa.slice(0, 2000);
  const aprovadoPor = texto(p.approved_by);
  if (aprovadoPor) extra.approved_by = aprovadoPor.slice(0, 255);

  const corpo: CorpoCallbackGifts = {
    external_quote_id: externalId,
    event_type: evento,
    occurred_at: occurredAt,
    payload: extra,
  };
  if (isUuid(p.quote_id)) corpo.crm_quote_id = p.quote_id;
  if (status) corpo.status = status;

  return { ok: true, corpo };
}
