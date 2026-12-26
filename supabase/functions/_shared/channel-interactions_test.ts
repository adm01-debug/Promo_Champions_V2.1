import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import {
  recordInboundInteraction,
  recordOutboundInteraction,
} from "./channel-interactions.ts";

type Row = Record<string, unknown>;

function assertEquals(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${message}: esperado ${JSON.stringify(expected)}, veio ${
        JSON.stringify(actual)
      }`,
    );
  }
}

/** Banco em memória só com o que o módulo usa do client do Supabase. */
function fakeDb(tables: Record<string, Row[]>) {
  const read = (row: Row, column: string) => {
    const [base, key] = column.split("->>");
    return key ? (row[base!] as Row | undefined)?.[key] : row[base!];
  };
  const db = {
    from(table: string) {
      const rows = (tables[table] ??= []);
      const filters: ((r: Row) => boolean)[] = [];
      let patch: Row | null = null;
      let newestFirst = false;
      const matched = () => {
        const found = rows.filter((r) => filters.every((f) => f(r)));
        return newestFirst ? found.reverse() : found;
      };
      const query = {
        select: () => query,
        eq(column: string, value: unknown) {
          filters.push((r) => read(r, column) === value);
          return query;
        },
        neq(column: string, value: unknown) {
          filters.push((r) => read(r, column) !== value);
          return query;
        },
        in(column: string, values: unknown[]) {
          filters.push((r) => values.includes(read(r, column)));
          return query;
        },
        filter: (column: string, _op: string, value: unknown) =>
          query.eq(column, value),
        order() {
          newestFirst = true;
          return query;
        },
        limit: () => query,
        maybeSingle: () =>
          Promise.resolve({ data: matched()[0] ?? null, error: null }),
        insert(row: Row) {
          rows.push({ id: `${table}-${rows.length + 1}`, ...row });
          return Promise.resolve({ error: null });
        },
        update(changes: Row) {
          patch = changes;
          return query;
        },
        then(resolve: (value: { error: null }) => unknown) {
          if (patch) matched().forEach((r) => Object.assign(r, patch));
          return Promise.resolve({ error: null }).then(resolve);
        },
      };
      return query;
    },
  };
  return db as unknown as SupabaseClient;
}

const base = () => ({
  salespeople: [{ id: "sp-1", auth_user_id: "user-1" }],
  sequence_enrollments: [
    { id: "enr-1", contact_id: "deal-1", contact_type: "lead" },
  ],
  sales: [{ id: "deal-1", client_name: "Cliente A" }],
  outbound_messages: [{
    owner_id: "user-1",
    enrollment_id: "enr-1",
    channel: "whatsapp",
    to_number: "5511999990000",
    status: "sent",
  }],
  channel_interactions: [] as Row[],
});

const reply = {
  from: "5511999990000",
  text: "Pode mandar",
  pushName: "Ana",
  receivedAt: "2026-12-26T12:00:00.000Z",
  providerMessageId: "wamid-in-1",
  instanceOwnerIds: ["user-1"],
};

Deno.test("envio grava a interação do vendedor com contato e negócio do lead", async () => {
  const tables = base();
  await recordOutboundInteraction(fakeDb(tables), {
    ownerId: "user-1",
    channel: "whatsapp",
    to: "5511999990000",
    body: "Olá",
    sent: true,
    enrollmentId: "enr-1",
  });
  const [row] = tables.channel_interactions;
  assertEquals(
    [row!.salesperson_id, row!.contact_name, row!.deal_id, row!.status],
    ["sp-1", "Cliente A", "deal-1", "sent"],
    "linha gravada",
  );
});

Deno.test("remetente sem linha em salespeople não entra no painel", async () => {
  const tables = base();
  await recordOutboundInteraction(fakeDb(tables), {
    ownerId: "admin-sem-carteira",
    channel: "sms",
    to: "5511999990000",
    body: "Olá",
    sent: false,
  });
  assertEquals(tables.channel_interactions.length, 0, "nada gravado");
});

Deno.test("resposta grava a entrada, marca o envio como respondido e não duplica", async () => {
  const tables = base();
  const db = fakeDb(tables);
  await recordOutboundInteraction(db, {
    ownerId: "user-1",
    channel: "whatsapp",
    to: "5511999990000",
    body: "Olá",
    sent: true,
    enrollmentId: "enr-1",
  });
  await recordInboundInteraction(db, reply);
  await recordInboundInteraction(db, reply);

  assertEquals(
    tables.channel_interactions.map((r) => [r.direction, r.status, r.deal_id]),
    [["outbound", "replied", "deal-1"], ["inbound", "delivered", "deal-1"]],
    "envio respondido e uma única entrada",
  );
});

Deno.test("resposta a envio anterior ao histórico ainda entra, sem marcar envio", async () => {
  const tables = base();
  await recordInboundInteraction(fakeDb(tables), reply);
  const [row] = tables.channel_interactions;
  assertEquals(
    [row!.direction, row!.contact_name, row!.salesperson_id],
    ["inbound", "Cliente A", "sp-1"],
    "entrada",
  );
});

Deno.test("número que o sistema nunca contatou não entra no painel", async () => {
  const tables = base();
  await recordInboundInteraction(fakeDb(tables), {
    ...reply,
    from: "5511888880000",
  });
  await recordInboundInteraction(fakeDb(tables), {
    ...reply,
    instanceOwnerIds: ["outro-vendedor"],
  });
  assertEquals(tables.channel_interactions.length, 0, "nada gravado");
});

Deno.test("edges gravam o histórico e o código de MFA fica de fora", async () => {
  const read = (path: string) =>
    Deno.readTextFile(new URL(path, import.meta.url));
  const send = await read("../send-multichannel-message/index.ts");
  const inbound = await read("../whatsapp-inbound-webhook/index.ts");
  const mfa = await read("../mfa-sms-code/index.ts");
  assertEquals(
    [
      send.includes("await recordOutboundInteraction("),
      send.includes("payload.registrarInteracao || !internalRequest"),
      inbound.includes("await recordInboundInteraction("),
      mfa.includes("registrarInteracao: false"),
    ],
    [true, true, true, true],
    "ligações",
  );
});
