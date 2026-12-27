// A proposta vai ao cliente com o PDF ANEXADO, nunca com link (decisão do dono, 27/12/2026),
// e o Champions não manda WhatsApp direto: quem manda é o Zapp. Sobe os handlers reais do
// envio da proposta e do e-mail, com Supabase e provedor de e-mail falsos no lugar do fetch.
import { assert, assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";
import { montarAnexoPdf, PDF_MAXIMO } from "./anexo.ts";

const BASE = "http://supabase.teste";
const SERVICO = "chave-servico-de-teste";
Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_ANON_KEY", "chave-anon-de-teste");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", SERVICO);
Deno.env.set("RESEND_API_KEY", "chave-de-teste");
Deno.env.set("BULK_EMAIL_FROM", "propostas@teste.local");

type Handler = (req: Request) => Promise<Response>;
async function carregar(importar: () => Promise<unknown>): Promise<Handler> {
  let handler: Handler | undefined;
  const original = Deno.serve;
  Deno.serve = ((h: Handler) => {
    handler = h;
    return {};
  }) as unknown as typeof Deno.serve;
  try {
    await importar();
  } finally {
    Deno.serve = original;
  }
  assert(handler, "a function não registrou handler em Deno.serve");
  return handler;
}
const proposta = await carregar(() => import("./index.ts"));
const email = await carregar(() => import("../send-transactional-email/index.ts"));

const ID = "11111111-1111-4111-8111-111111111111";
const PDF = new TextEncoder().encode("%PDF-1.7 proposta de teste");
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

interface Cena {
  pdf_url?: string | null;
  arquivo?: Uint8Array | null;
  channels?: string[];
}
async function enviar({ pdf_url, arquivo = PDF, channels = ["email"] }: Cena) {
  const provedor: Record<string, unknown>[] = [];
  const outras: string[] = [];
  const gravou: { tabela: string; corpo: Record<string, unknown> }[] = [];
  const falso: typeof fetch = async (entrada, opcoes) => {
    const req = new Request(entrada, opcoes);
    const url = new URL(req.url);
    if (url.hostname === "api.resend.com") {
      provedor.push(await req.json());
      return json({ id: "msg-1" });
    }
    if (url.pathname === "/functions/v1/send-transactional-email") return await email(req);
    if (url.pathname.startsWith("/functions/v1/")) {
      outras.push(url.pathname);
      return json({ ok: true });
    }
    if (url.pathname === "/auth/v1/user") return json({ id: "u1", role: "authenticated", aud: "authenticated" });
    if (url.pathname.startsWith("/storage/v1/object/")) {
      if (req.method !== "GET") outras.push(`${req.method} ${url.pathname}`);
      return arquivo ? new Response(new Uint8Array(arquivo)) : json({ message: "Object not found" }, 404);
    }
    if (url.pathname === "/rest/v1/rpc/is_admin_or_manager") return json(true);
    if (url.pathname === "/rest/v1/rpc/orcamento_preparar_envio") {
      return json({ valid_until: "2027-01-03", pedido_minimo: 3500, bloqueado: false });
    }
    if (req.method !== "GET") {
      gravou.push({ tabela: url.pathname.replace("/rest/v1/", ""), corpo: JSON.parse(await req.text() || "{}") });
      return json([], 201);
    }
    if (url.pathname === "/rest/v1/quotes") {
      return json({
        id: ID, quote_number: "ORC-7/A", client_name: "Empresa", client_email: "compras@empresa.com.br",
        client_phone: "11999990000", total_value: 4000, valid_until: null, pdf_url: pdf_url ?? null,
        client_id: "c1", notes: null, created_by: "v1",
      });
    }
    return json(req.headers.get("Accept")?.includes("vnd.pgrst.object") ? null : []);
  };
  const real = globalThis.fetch;
  globalThis.fetch = falso;
  try {
    const res = await proposta(
      new Request(`${BASE}/functions/v1/send-quote-to-client`, {
        method: "POST",
        headers: { Authorization: "Bearer jwt-do-vendedor", "Content-Type": "application/json" },
        body: JSON.stringify({ quote_id: ID, channels }),
      }),
    );
    return { status: res.status, corpo: await res.json(), provedor, outras, gravou };
  } finally {
    globalThis.fetch = real;
  }
}
const GUARDADO = `${BASE}/storage/v1/object/public/quote-pdfs/v1/proposta.pdf`;
const semLink = (corpo: unknown) => {
  const texto = JSON.stringify(corpo);
  assert(!/storage\/v1|token=|href=/.test(texto), `não pode haver link para o arquivo: ${texto.slice(0, 200)}`);
};
const semRecursos = { sanitizeResources: false, sanitizeOps: false };

Deno.test({ name: "o PDF vai anexado e o cliente não recebe link", ...semRecursos, fn: async () => {
  const r = await enviar({ pdf_url: GUARDADO });
  assertEquals([r.status, r.corpo.success, r.corpo.pdf_attached, r.corpo.pdf_error], [200, true, true, null]);
  assertEquals(r.provedor.length, 1);
  const [anexo] = r.provedor[0].attachments as { filename: string; content: string }[];
  assertEquals(anexo.filename, "proposta-ORC-7-A.pdf");
  assertEquals(decodeBase64(anexo.content), PDF);
  assert(String(r.provedor[0].html).includes("anexada a este e-mail"));
  semLink(r.provedor[0]);
  semLink(r.corpo);
  assertEquals(r.outras, [], "não assina endereço nem chama outra função");
} });

Deno.test({ name: "arquivo que não abre: a proposta segue e o vendedor fica sabendo", ...semRecursos, fn: async () => {
  for (const [cena, motivo] of [
    [{ pdf_url: GUARDADO, arquivo: null }, /not found|encontrado/i],
    [{ pdf_url: GUARDADO, arquivo: new TextEncoder().encode("<html>") }, /não é um PDF/],
    [{ pdf_url: "https://outro.site/x.pdf" }, /fora do padrão/],
  ] as [Cena, RegExp][]) {
    const r = await enviar(cena);
    assertEquals([r.corpo.success, r.corpo.pdf_attached, "attachments" in r.provedor[0]], [true, false, false]);
    assert(motivo.test(r.corpo.pdf_error), `motivo: ${r.corpo.pdf_error}`);
    assert(!String(r.provedor[0].html).includes("anexada"));
    semLink(r.provedor[0]);
  }
} });

Deno.test({ name: "WhatsApp não sai do Champions, nem junto do e-mail nem sozinho", ...semRecursos, fn: async () => {
  const junto = await enviar({ pdf_url: GUARDADO, channels: ["email", "whatsapp"] });
  assertEquals([junto.corpo.success, junto.corpo.channels.whatsapp], [true, { skipped: "disponível quando o Zapp estiver ligado" }]);
  assertEquals(junto.outras, []);
  const registro = junto.gravou.find((g) => g.tabela === "client_interactions")?.corpo;
  assertEquals((registro?.metadata as { channels: string[] }).channels, ["email"], "o histórico diz só o canal que saiu");
  const so = await enviar({ pdf_url: GUARDADO, channels: ["whatsapp"] });
  assertEquals([so.corpo.success, so.provedor.length, so.outras.length], [false, 0, 0]);
  assert(!so.gravou.some((g) => g.tabela === "quotes"), "sem envio, o orçamento não vira enviado");
} });

Deno.test({ name: "e-mail recusa anexo que não é o nosso PDF", ...semRecursos, fn: async () => {
  const real = globalThis.fetch;
  globalThis.fetch = (() => Promise.resolve(json({ id: "x" }))) as typeof fetch;
  try {
    const bom = montarAnexoPdf(PDF, "1");
    const manda = (attachments: unknown) =>
      email(new Request(`${BASE}/functions/v1/send-transactional-email`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SERVICO}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to: "a@b.com.br", subject: "s", html: "<p>x</p>", attachments }),
      }));
    for (const ruim of [
      [], [bom, bom], [{ ...bom, filename: "x.exe" }], [{ ...bom, filename: "../x.pdf" }],
      [{ ...bom, content: "PGh0bWw+" }], [{ filename: "x.pdf", path: "https://site/x.pdf" }],
    ]) {
      const r = await manda(ruim);
      assertEquals([r.status, (await r.json()).error], [400, "invalid_payload"]);
    }
    const r = await manda([bom]);
    assertEquals(r.status, 200);
    await r.body?.cancel();
  } finally {
    globalThis.fetch = real;
  }
} });

Deno.test("anexo: teto de 10 MB, vazio recusado e nome sem número", () => {
  assertThrows(() => montarAnexoPdf(new Uint8Array(), "1"), Error, "vazio");
  assertThrows(() => montarAnexoPdf(new Uint8Array(PDF_MAXIMO + 1), "1"), Error, "10 MB");
  assertEquals(montarAnexoPdf(PDF, null).filename, "proposta.pdf");
});
