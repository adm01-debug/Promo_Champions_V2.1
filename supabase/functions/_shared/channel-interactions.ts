// Espelha envios e respostas de WhatsApp/SMS em `channel_interactions`, a fonte
// dos cartões e da linha do tempo de /multichannel. `db` é o client service_role.
//
// Só entra no painel quem tem linha em `salespeople`. Entrada só é registrada
// quando o número já recebeu mensagem pelo sistema (é resposta), para não
// copiar conversa alheia ao CRM.
//
// Inserir entrada com `deal_id` dispara `trg_auto_pause_cadence_on_response`,
// que pausa a cadência do negócio quando ela está com "parar ao responder".

import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";

const PREVIEW_LENGTH = 200;

interface Contact {
  name: string | null;
  dealId: string | null;
}

export interface OutboundInteraction {
  ownerId: string;
  channel: "whatsapp" | "sms";
  /** Telefone só com dígitos, igual ao `to_number` de `outbound_messages`. */
  to: string;
  body: string;
  sent: boolean;
  enrollmentId?: string | null;
  providerMessageId?: string | null;
}

export interface InboundInteraction {
  /** Telefone do contato, só com dígitos. */
  from: string;
  text: string;
  pushName: string | null;
  receivedAt: string;
  providerMessageId: string;
  /** Donos da instância que recebeu; null quando a instância não é conhecida. */
  instanceOwnerIds: string[] | null;
}

async function salespersonIdOf(
  db: SupabaseClient,
  authUserId: string,
): Promise<string | null> {
  const { data, error } = await db
    .from("salespeople")
    .select("id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function contactOfEnrollment(
  db: SupabaseClient,
  enrollmentId: string | null | undefined,
): Promise<Contact> {
  const none: Contact = { name: null, dealId: null };
  if (!enrollmentId) return none;

  const { data: enrollment, error } = await db
    .from("sequence_enrollments")
    .select("contact_id, contact_type")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (error) throw error;
  if (!enrollment) return none;

  // Mesmo mapeamento do sequence-runner: lead é a própria linha de `sales`.
  const source = enrollment.contact_type === "lead"
    ? { table: "sales", columns: "id, client_name" }
    : enrollment.contact_type === "client"
    ? { table: "clients", columns: "name" }
    : { table: "account_contacts", columns: "name, sale_id" };

  const { data, error: contactError } = await db
    .from(source.table)
    .select(source.columns)
    .eq("id", enrollment.contact_id)
    .maybeSingle();
  if (contactError) throw contactError;
  const row = data as
    | { id?: string; name?: string; client_name?: string; sale_id?: string }
    | null;
  if (!row) return none;

  return enrollment.contact_type === "lead"
    ? { name: row.client_name ?? null, dealId: row.id ?? null }
    : { name: row.name ?? null, dealId: row.sale_id ?? null };
}

export async function recordOutboundInteraction(
  db: SupabaseClient,
  message: OutboundInteraction,
): Promise<void> {
  const salespersonId = await salespersonIdOf(db, message.ownerId);
  if (!salespersonId) return;

  const contact = await contactOfEnrollment(db, message.enrollmentId);
  const { error } = await db.from("channel_interactions").insert({
    salesperson_id: salespersonId,
    channel: message.channel,
    direction: "outbound",
    contact_name: contact.name ?? message.to,
    contact_info: message.to,
    message_preview: message.body.slice(0, PREVIEW_LENGTH),
    status: message.sent ? "sent" : "failed",
    deal_id: contact.dealId,
    metadata: { provider_message_id: message.providerMessageId ?? null },
  });
  if (error) throw error;
}

/** Idempotente por `providerMessageId`: o provedor reentrega o mesmo evento. */
export async function recordInboundInteraction(
  db: SupabaseClient,
  message: InboundInteraction,
): Promise<void> {
  const { data: existing, error: existingError } = await db
    .from("channel_interactions")
    .select("id")
    .eq("direction", "inbound")
    .filter("metadata->>provider_message_id", "eq", message.providerMessageId)
    .limit(1)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) return;

  let sentQuery = db
    .from("outbound_messages")
    .select("owner_id, enrollment_id")
    .eq("channel", "whatsapp")
    .eq("to_number", message.from)
    .neq("status", "failed");
  if (message.instanceOwnerIds) {
    // Só os donos de uma instância Evolution: lista curta, não estoura a URL.
    // chunked-in-lint-ignore-next-line
    sentQuery = sentQuery.in("owner_id", message.instanceOwnerIds);
  }
  const { data: sent, error: sentError } = await sentQuery
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (sentError) throw sentError;
  if (!sent) return;

  const salespersonId = await salespersonIdOf(db, sent.owner_id);
  if (!salespersonId) return;

  const { data: previous, error: previousError } = await db
    .from("channel_interactions")
    .select("id, contact_name, deal_id")
    .eq("salesperson_id", salespersonId)
    .eq("channel", "whatsapp")
    .eq("direction", "outbound")
    .eq("contact_info", message.from)
    .neq("status", "failed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (previousError) throw previousError;

  const contact: Contact = previous
    ? { name: previous.contact_name, dealId: previous.deal_id }
    : await contactOfEnrollment(db, sent.enrollment_id);

  // Antes do insert: se falhar, a reentrega refaz (a marcação é idempotente).
  if (previous) {
    const { error } = await db
      .from("channel_interactions")
      .update({ status: "replied" })
      .eq("id", previous.id);
    if (error) throw error;
  }

  const { error } = await db.from("channel_interactions").insert({
    salesperson_id: salespersonId,
    channel: "whatsapp",
    direction: "inbound",
    contact_name: contact.name && contact.name !== message.from
      ? contact.name
      : message.pushName ?? message.from,
    contact_info: message.from,
    message_preview: message.text.slice(0, PREVIEW_LENGTH),
    status: "delivered",
    deal_id: contact.dealId,
    metadata: { provider_message_id: message.providerMessageId },
    created_at: message.receivedAt,
  });
  if (error) throw error;
}
