// Callback com CallDuration/Price tortos: o número ruim não pode virar null por cima do valor da ligação,
// e o callback continua aceito (a Twilio não reenvia). Sobe o handler real com um Supabase falso no fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
const URL_DA_FUNCAO = `${BASE}/functions/v1/twilio-call-status`;
const TOKEN = "token-twilio-de-teste";

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const original = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = original;

async function assinar(form: Record<string, string>): Promise<string> {
  const ordenado = Object.entries(form).sort(([a], [b]) => (a < b ? -1 : 1));
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(TOKEN), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const assinatura = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(URL_DA_FUNCAO + ordenado.map(([k, v]) => k + v).join("")));
  return btoa(String.fromCharCode(...new Uint8Array(assinatura)));
}

async function chamar(form: Record<string, string>, assinatura?: string) {
  Deno.env.set("SUPABASE_URL", BASE);
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");
  Deno.env.set("TWILIO_AUTH_TOKEN", TOKEN);
  let gravado: Record<string, unknown> | undefined;
  const fetchReal = globalThis.fetch;
  globalThis.fetch = (async (alvo: Request | URL | string, opcoesDoFetch?: RequestInit) => {
    const url = String(alvo instanceof Request ? alvo.url : alvo);
    if (url.includes("/twilio_call_sessions")) {
      if (opcoesDoFetch?.method === "PATCH") gravado = JSON.parse(String(opcoesDoFetch.body));
      return Response.json([{ call_sid: form.CallSid, owner_id: null }]);
    }
    if (url.includes("/webhook_inbound_dedupe")) return Response.json({ id: "reserva" }, { status: 201 });
    return Response.json([]);
  }) as typeof fetch;
  try {
    const r = await handler!(
      new Request(URL_DA_FUNCAO, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Twilio-Signature": assinatura ?? await assinar(form) },
        body: new URLSearchParams(form).toString(),
      }),
    );
    return { status: r.status, corpo: await r.text(), gravado };
  } finally {
    globalThis.fetch = fetchReal;
    Deno.env.delete("TWILIO_AUTH_TOKEN");
  }
}

const opcoes = { sanitizeOps: false, sanitizeResources: false };

Deno.test({ ...opcoes, name: "duracao e preco validos sao gravados como numero", fn: async () => {
  const r = await chamar({ CallSid: "CA1", CallStatus: "in-progress", CallDuration: "42", Price: "-0.01500" });
  assertEquals([r.status, r.gravado], [200, { status: "in-progress", duration_seconds: 42, price: -0.015 }]);
} });

Deno.test({ ...opcoes, name: "numero torto e ignorado e o status continua gravado", fn: async () => {
  const r = await chamar({ CallSid: "CA2", CallStatus: "in-progress", CallDuration: "abc", Price: "US$ 1" });
  assertEquals([r.status, r.corpo, r.gravado], [200, "ok", { status: "in-progress" }]);
  const emBranco = await chamar({ CallSid: "CA4", CallStatus: "in-progress", CallDuration: " ", Price: " " });
  assertEquals(emBranco.gravado, { status: "in-progress" });
} });

Deno.test({ ...opcoes, name: "assinatura errada continua 401, no formato unico de erro", fn: async () => {
  const r = await chamar({ CallSid: "CA3" }, "assinatura-forjada");
  const corpo = JSON.parse(r.corpo);
  assertEquals([r.status, corpo.ok, corpo.error.code, corpo.error.message], [401, false, "UNAUTHORIZED", "invalid_signature"]);
} });
