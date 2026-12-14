import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { alertFromEmail, resolveAlertRecipients } from "./alert-escalation.ts";

// Em produção nem ALERT_ESCALATION_EMAIL nem ADMIN_NOTIFICATION_EMAIL estavam
// configurados: com RESEND_API_KEY presente mas sem destinatário, a escalação
// por e-mail ficava "skipped" em silêncio e nenhum alerta crítico chegava a
// ninguém. Estes testes travam o contrato do resolvedor, incluindo o fallback
// que lê os admins do banco sem exigir secret novo.

const ENV_KEYS = [
  "ALERT_FROM_EMAIL",
  "ALERT_ESCALATION_EMAIL",
  "ADMIN_NOTIFICATION_EMAIL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
];

function limparEnv(): Map<string, string | undefined> {
  const antes = new Map<string, string | undefined>();
  for (const k of ENV_KEYS) {
    antes.set(k, Deno.env.get(k));
    Deno.env.delete(k);
  }
  return antes;
}

function restaurarEnv(antes: Map<string, string | undefined>) {
  for (const [k, v] of antes) {
    if (v === undefined) Deno.env.delete(k);
    else Deno.env.set(k, v);
  }
}

/**
 * O resolvedor guarda o resultado do banco em cache por 5 min no isolate.
 * Para manter os testes independentes, cada caso que exercita o fallback
 * aponta para uma URL diferente — a chave de cache é o resultado, então um
 * caso que resolve via env nunca popula o cache.
 */
Deno.test("resolveAlertRecipients: ALERT_ESCALATION_EMAIL tem precedência", async () => {
  const antes = limparEnv();
  try {
    Deno.env.set("ALERT_ESCALATION_EMAIL", "ops@exemplo.com");
    Deno.env.set("ADMIN_NOTIFICATION_EMAIL", "ignorado@exemplo.com");
    assertEquals(await resolveAlertRecipients(), ["ops@exemplo.com"]);
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: cai em ADMIN_NOTIFICATION_EMAIL", async () => {
  const antes = limparEnv();
  try {
    Deno.env.set("ADMIN_NOTIFICATION_EMAIL", "admin@exemplo.com");
    assertEquals(await resolveAlertRecipients(), ["admin@exemplo.com"]);
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: aceita lista separada por vírgula e apara espaços", async () => {
  const antes = limparEnv();
  try {
    Deno.env.set("ALERT_ESCALATION_EMAIL", " a@x.com , b@x.com ,, c@x.com ");
    assertEquals(await resolveAlertRecipients(), [
      "a@x.com",
      "b@x.com",
      "c@x.com",
    ]);
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: sem env e sem credencial de banco devolve vazio", async () => {
  const antes = limparEnv();
  try {
    assertEquals(await resolveAlertRecipients(), []);
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: sem env busca os admins no banco", async () => {
  const antes = limparEnv();
  const fetchOriginal = globalThis.fetch;
  const chamadas: string[] = [];
  try {
    Deno.env.set("SUPABASE_URL", "https://projeto-admins.supabase.co/");
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-de-teste");

    globalThis.fetch = ((entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      chamadas.push(url);
      if (url.includes("/user_roles")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([{ user_id: "u-1" }, { user_id: "u-2" }]),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url.includes("/salespeople")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              { email: "um@promobrindes.com.br" },
              { email: "dois@promobrindes.com.br" },
              // duplicado de propósito: o resolvedor precisa deduplicar
              { email: "um@promobrindes.com.br" },
            ]),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(new Response("não esperado", { status: 500 }));
    }) as typeof fetch;

    const emails = await resolveAlertRecipients();

    assertEquals(emails, [
      "um@promobrindes.com.br",
      "dois@promobrindes.com.br",
    ]);
    // Filtra por papel admin e cruza pelos ids retornados.
    assertEquals(chamadas[0].includes("role=eq.admin"), true);
    assertEquals(chamadas[1].includes("u-1"), true);
    assertEquals(chamadas[1].includes("u-2"), true);
    // Não traz linha sem e-mail.
    assertEquals(chamadas[1].includes("email=not.is.null"), true);
  } finally {
    globalThis.fetch = fetchOriginal;
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: nenhum admin no banco devolve vazio", async () => {
  const antes = limparEnv();
  const fetchOriginal = globalThis.fetch;
  try {
    Deno.env.set("SUPABASE_URL", "https://projeto-sem-admin.supabase.co");
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-de-teste");
    globalThis.fetch = (() =>
      Promise.resolve(
        new Response("[]", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )) as typeof fetch;

    assertEquals(await resolveAlertRecipients(), []);
  } finally {
    globalThis.fetch = fetchOriginal;
    restaurarEnv(antes);
  }
});

Deno.test("resolveAlertRecipients: falha de rede não propaga exceção", async () => {
  const antes = limparEnv();
  const fetchOriginal = globalThis.fetch;
  try {
    Deno.env.set("SUPABASE_URL", "https://projeto-que-cai.supabase.co");
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-de-teste");
    globalThis.fetch = (() =>
      Promise.reject(new TypeError("rede indisponível"))) as typeof fetch;

    // Alerta nunca deve morrer por causa do canal de alerta.
    assertEquals(await resolveAlertRecipients(), []);
  } finally {
    globalThis.fetch = fetchOriginal;
    restaurarEnv(antes);
  }
});

// Etapa 183 (achado A-107): o remetente NAO tem valor de reserva. Antes, sem
// ALERT_FROM_EMAIL, o envio saia de `onboarding@resend.dev` — que o Resend so
// entrega para o email da propria conta — e era registrado como "sent". Estes
// testes travam a falha explicita.
Deno.test("alertFromEmail: usa ALERT_FROM_EMAIL configurado, apara espacos", () => {
  const antes = limparEnv();
  try {
    Deno.env.set("ALERT_FROM_EMAIL", "  Alertas <alertas@promobrindes.com.br>  ");
    assertEquals(alertFromEmail(), "Alertas <alertas@promobrindes.com.br>");
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("alertFromEmail: sem ALERT_FROM_EMAIL falha em vez de usar o remetente de teste", () => {
  const antes = limparEnv();
  try {
    let erro: Error | null = null;
    try {
      alertFromEmail();
    } catch (e) {
      erro = e as Error;
    }
    assertEquals(erro instanceof Error, true);
    // A mensagem precisa dizer o que configurar; "onboarding@resend.dev" so
    // pode aparecer como explicacao do motivo, nunca como remetente devolvido.
    assertEquals(erro!.message.includes("ALERT_FROM_EMAIL"), true);
  } finally {
    restaurarEnv(antes);
  }
});

Deno.test("alertFromEmail: env vazia conta como ausente", () => {
  const antes = limparEnv();
  try {
    Deno.env.set("ALERT_FROM_EMAIL", "   ");
    let falhou = false;
    try {
      alertFromEmail();
    } catch {
      falhou = true;
    }
    assertEquals(falhou, true);
  } finally {
    restaurarEnv(antes);
  }
});
