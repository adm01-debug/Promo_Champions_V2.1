import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from '../_shared/request-id.ts';
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import {
  emailsDosTickets,
  paginar,
  paginarPorCursor,
  provedoresConfigurados,
  type Provider,
  resolverVinculo,
  TAMANHO_DA_PAGINA,
  type TicketBruto,
} from "./vinculo.ts";

function requireArray(value: unknown, label: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label}: expected array, got ${typeof value}`);
  }
  return value;
}

interface SyncRequest {
  provider?: Provider;
  account_id?: string;
  account_email_domain?: string;
}

async function fetchZendesk(domain: string, email: string, token: string) {
  const auth = btoa(`${email}/token:${token}`);
  // `/tickets.json` pagina de verdade (o /recent.json nao); ordenado por
  // atualizacao para a primeira pagina trazer o que mudou agora.
  const { itens, truncado, paginas } = await paginar<Record<string, unknown>>(
    async (pagina) => {
      const url =
        `https://${domain}.zendesk.com/api/v2/tickets.json` +
        `?per_page=${TAMANHO_DA_PAGINA}&page=${pagina}&sort_by=updated_at&sort_order=desc`;
      const r = await fetchWithTimeout(url, { headers: { Authorization: `Basic ${auth}` } });
      if (!r.ok) throw new Error(`Zendesk ${r.status}`);
      const j = await r.json();
      return requireArray(j.tickets, "Zendesk tickets");
    },
  );
  const tickets: TicketBruto[] = itens.map((t: Record<string, unknown>) => ({
    external_id: String(t.id),
    subject: String(t.subject ?? "(sem assunto)"),
    description: String(t.description ?? ""),
    status: ["new", "open"].includes(String(t.status)) ? "open" : String(t.status) === "pending" ? "pending" : String(t.status) === "solved" ? "resolved" : "closed",
    priority: String(t.priority ?? "normal"),
    requester_email: (t.requester as { email?: string } | undefined)?.email ?? null,
    created_at: t.created_at,
    resolved_at: ["solved", "closed"].includes(String(t.status)) ? t.updated_at : null,
  }));
  return { tickets, truncado, paginas };
}

async function fetchIntercom(token: string) {
  const { itens, truncado, paginas } = await paginarPorCursor<Record<string, unknown>>(
    async (cursor) => {
      const url = new URL("https://api.intercom.io/conversations");
      url.searchParams.set("per_page", String(TAMANHO_DA_PAGINA));
      if (cursor) url.searchParams.set("starting_after", cursor);
      const r = await fetchWithTimeout(url.toString(), {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Intercom-Version": "2.11" },
      });
      if (!r.ok) throw new Error(`Intercom ${r.status}`);
      const j = await r.json();
      const itensDaPagina = requireArray(j.conversations, "Intercom conversations");
      // Paginacao por cursor do Intercom: pages.next.starting_after.
      const next = (j.pages as { next?: { starting_after?: string } | null } | undefined)?.next;
      return { itens: itensDaPagina, proximo: next?.starting_after ?? null };
    },
  );
  const tickets: TicketBruto[] = itens.map((c: Record<string, unknown>) => ({
    external_id: String(c.id),
    subject: String((c.source as { subject?: string } | undefined)?.subject ?? "Conversa Intercom"),
    description: String((c.source as { body?: string } | undefined)?.body ?? "").replace(/<[^>]+>/g, "").slice(0, 500),
    status: c.state === "open" ? "open" : c.state === "snoozed" ? "pending" : "closed",
    priority: c.priority === "priority" ? "high" : "normal",
    requester_email: ((c.contacts as { contacts?: Array<{ email?: string }> } | undefined)?.contacts?.[0]?.email) ?? null,
    created_at: new Date(((c.created_at as number) ?? 0) * 1000).toISOString(),
    resolved_at: c.state === "closed" ? new Date(((c.updated_at as number) ?? 0) * 1000).toISOString() : null,
  }));
  return { tickets, truncado, paginas };
}

async function fetchFreshdesk(domain: string, apiKey: string) {
  const auth = btoa(`${apiKey}:X`);
  const { itens, truncado, paginas } = await paginar<Record<string, unknown>>(
    async (pagina) => {
      const r = await fetchWithTimeout(
        `https://${domain}.freshdesk.com/api/v2/tickets` +
          `?per_page=${TAMANHO_DA_PAGINA}&page=${pagina}&order_by=updated_at&order_type=desc`,
        { headers: { Authorization: `Basic ${auth}` } },
      );
      if (!r.ok) throw new Error(`Freshdesk ${r.status}`);
      return requireArray(await r.json(), "Freshdesk tickets");
    },
  );
  const statusMap: Record<number, string> = { 2: "open", 3: "pending", 4: "resolved", 5: "closed" };
  const prioMap: Record<number, string> = { 1: "low", 2: "normal", 3: "high", 4: "urgent" };
  const tickets: TicketBruto[] = itens.map((t: Record<string, unknown>) => ({
    external_id: String(t.id),
    subject: String(t.subject ?? "(sem assunto)"),
    description: String(t.description_text ?? "").slice(0, 500),
    status: statusMap[t.status as number] ?? "open",
    priority: prioMap[t.priority as number] ?? "normal",
    // A lista do Freshdesk nao traz o e-mail do solicitante; sem ele o ticket
    // nao tem como ser vinculado a conta (ver vinculo.ts).
    requester_email: typeof t.requester_email === "string" ? t.requester_email : null,
    created_at: t.created_at,
    resolved_at: [4, 5].includes(t.status as number) ? t.updated_at : null,
  }));
  return { tickets, truncado, paginas };
}

async function sincronizar(
  supabase: SupabaseClient,
  provider: Provider,
  account_id: string | undefined,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  let coletado: { tickets: TicketBruto[]; truncado: boolean; paginas: number } = {
    tickets: [],
    truncado: false,
    paginas: 0,
  };
  if (provider === "zendesk") {
    const domain = Deno.env.get("ZENDESK_DOMAIN");
    const email = Deno.env.get("ZENDESK_EMAIL");
    const token = Deno.env.get("ZENDESK_API_TOKEN");
    if (!domain || !email || !token) throw new Error("Zendesk não configurado (ZENDESK_DOMAIN/EMAIL/API_TOKEN)");
    coletado = await fetchZendesk(domain, email, token);
  } else if (provider === "intercom") {
    const token = Deno.env.get("INTERCOM_ACCESS_TOKEN");
    if (!token) throw new Error("Intercom não configurado (INTERCOM_ACCESS_TOKEN)");
    coletado = await fetchIntercom(token);
  } else if (provider === "freshdesk") {
    const domain = Deno.env.get("FRESHDESK_DOMAIN");
    const apiKey = Deno.env.get("FRESHDESK_API_KEY");
    if (!domain || !apiKey) throw new Error("Freshdesk não configurado (FRESHDESK_DOMAIN/API_KEY)");
    coletado = await fetchFreshdesk(domain, apiKey);
  }

  const tickets = coletado.tickets;

  // Vinculo ticket -> conta pelo e-mail de quem abriu. Antes daqui havia um
  // fallback `.limit(1)` que mandava TODO ticket para a primeira conta do
  // banco, sem erro: dado corrompido em silencio. Ver vinculo.ts.
  const emails = emailsDosTickets(tickets);
  const mapaEmailConta = new Map<string, string>();
  if (!account_id && emails.length > 0) {
    // `chunkedIn` e não `.in(...)` direto: dez páginas de cem tickets dão até
    // mil e-mails distintos, e `?email=in.(...)` com essa lista estoura o
    // limite de ~8KB de URL do PostgREST (o edge runtime derruba a conexão).
    let contatos: Array<{ email: string | null; account_id: string | null }> = [];
    try {
      contatos = await chunkedIn<{ email: string | null; account_id: string | null }>(
        emails,
        // O parametro se chama `chunk` porque o lint de chunkedIn
        // (_shared/chunked_in_lint_test.ts:60) reconhece o uso correto por
        // esse nome.
        (chunk) => supabase.from("account_contacts").select("email, account_id").in("email", chunk),
        { label: "helpdesk-sync account_contacts" },
      );
    } catch (contatosError) {
      console.error("helpdesk-sync account_contacts lookup failed:", contatosError);
      // A mensagem do erro fica so no log do servidor: devolve-la no corpo
      // expoe nome de tabela, coluna e texto do Postgres para quem chama
      // (CodeQL js/stack-trace-exposure) — e o repo e publico.
      return new Response(
        JSON.stringify({ error: "account_lookup_failed" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    for (const c of contatos) {
      const chave = (c.email ?? "").trim().toLowerCase();
      if (chave && c.account_id && !mapaEmailConta.has(chave)) {
        mapaEmailConta.set(chave, c.account_id);
      }
    }
  }

  const { linhas, sem_conta } = resolverVinculo(tickets, mapaEmailConta, provider, account_id ?? null);

  let upserted = 0;
  if (linhas.length > 0) {
    const { data: gravadas, error: upsertError } = await supabase
      .from("support_tickets")
      .upsert(linhas, { onConflict: "source,external_id" })
      .select("id");
    // O erro do upsert era engolido: `upserted` virava 0 e a resposta seguia
    // `ok: true`. Com o indice unico parcial, o onConflict nem inferia o
    // indice (42P10) e o sync nao gravava nada "com sucesso".
    if (upsertError) {
      console.error("helpdesk-sync upsert failed:", upsertError);
      return new Response(
        // Sem `detail`: ver o comentario do account_lookup_failed acima. O
        // `fetched` fica, porque e contagem, nao texto do banco.
        JSON.stringify({ error: "upsert_failed", fetched: tickets.length }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    upserted = (gravadas ?? []).length;
  }

  return new Response(
    JSON.stringify({
      ok: true,
      provider,
      fetched: tickets.length,
      upserted,
      sem_conta: sem_conta.length,
      emails_sem_conta: [...new Set(sem_conta.map(s => s.requester_email).filter(Boolean))].slice(0, 20),
      paginas: coletado.paginas,
      truncado: coletado.truncado,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

Deno.serve(withRequestId("helpdesk-sync", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // SEC: antes desta verificação, qualquer chamada com a anon key disparava
    // um sync externo (Zendesk/Intercom/Freshdesk) e escrevia em
    // support_tickets como service_role. Agora só passa job interno
    // (service_role ou X-Cron-Secret) ou usuário com papel admin/manager.
    let authorizedByCron = false;
    try {
      authorizedByCron = await isAuthorizedCronRequest(req, async () => {
        const { data, error } = await supabase
          .from("_internal_secrets")
          .select("value")
          .eq("key", "coaching_cron_secret")
          .maybeSingle();
        if (error) throw error;
        return (data as { value?: string | null } | null)?.value;
      });
    } catch (authError) {
      console.error("helpdesk-sync cron authorization unavailable:", authError);
      return new Response(JSON.stringify({ error: "authorization_unavailable" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (!authorizedByCron) {
      try {
        const caller = await getUserClient(req);
        const { data: allowed, error: roleError } = await caller.client.rpc(
          "is_admin_or_manager" as never,
          { _user_id: caller.userId } as never
        );
        if (roleError) throw roleError;
        if (!allowed) {
          return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      } catch (authError) {
        if (authError instanceof UnauthorizedError) {
          return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        console.error("helpdesk-sync authorization failed:", authError);
        return new Response(JSON.stringify({ error: "authorization_unavailable" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const body = (await req.json().catch(() => ({}))) as SyncRequest;
    const { provider, account_id } = body;
    if (!provider && !authorizedByCron) return new Response(JSON.stringify({ error: "provider required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    // `account_id` vira a conta de TODOS os tickets da chamada; valor torto
    // gravaria o lote inteiro no lugar errado, então é recusado antes de bater
    // no provedor externo.
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (account_id !== undefined && (typeof account_id !== "string" || !UUID_RE.test(account_id))) {
      return new Response(JSON.stringify({ error: "account_id_invalido" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (provider) return await sincronizar(supabase, provider, account_id, corsHeaders);

    // Rotina diaria: chega sem provedor e sincroniza todos os que tem credencial.
    const configurados = provedoresConfigurados((nome) => Deno.env.get(nome));
    const resultados = [];
    for (const p of configurados) {
      const r = await sincronizar(supabase, p, undefined, corsHeaders).catch((err) => {
        console.error(`helpdesk-sync ${p} falhou:`, err);
        return new Response(JSON.stringify({ error: "internal_error" }), { status: 500 });
      });
      resultados.push({ provider: p, status: r.status, ...(await r.json()) });
    }
    return new Response(
      JSON.stringify({ ok: resultados.every((r) => r.status === 200), configurados, resultados }),
      {
        status: resultados.some((r) => r.status !== 200) ? 502 : 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    console.error('helpdesk-sync error:', err);
    return new Response(JSON.stringify({ error: "internal_error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
