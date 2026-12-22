import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { runConnectionProbe, type ConnectionRow } from "../_shared/integration-probes.ts";

interface Body {
  connection_id: string;
  triggered_by?: "manual" | "auto";
}

Deno.serve(withRequestId("test-integration-connection", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Autorização: exige usuário autenticado com papel admin/manager (faz probes de rede com credenciais salvas).
    try {
      const caller = await getUserClient(req);
      const { data: allowed, error: roleError } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never
      );
      if (roleError) throw roleError;
      if (!allowed) {
        return errorEnvelope("FORBIDDEN", "forbidden", { requestId: ctx.requestId });
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return errorEnvelope("UNAUTHORIZED", "unauthorized", { requestId: ctx.requestId });
      }
      console.error("test-integration-connection authorization failed:", error);
      return errorEnvelope("INTERNAL_ERROR", "authorization_unavailable", {
        status: 503,
        requestId: ctx.requestId,
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { connection_id, triggered_by = "manual" } = (await req.json()) as Body;
    if (!connection_id) {
      return errorEnvelope("BAD_REQUEST", "connection_id required", {
        requestId: ctx.requestId,
      });
    }

    const { data: conn, error: connErr } = await supabase
      .from("integration_connections")
      .select("id, kind, label, config")
      .eq("id", connection_id)
      .maybeSingle();

    if (connErr || !conn) {
      return errorEnvelope("NOT_FOUND", "Connection not found", { requestId: ctx.requestId });
    }

    const c = conn as ConnectionRow;
    // Sondas em ../_shared/integration-probes.ts: o mesmo caminho que o job de
    // lote `run-integration-autotests` usa, para não haver dois testes de
    // conexão divergindo com o tempo.
    const { status, latency_ms, error } = await runConnectionProbe(c);

    await supabase.from("integration_health_checks").insert({
      connection_id: c.id,
      status,
      latency_ms,
      error,
      triggered_by,
    });

    // Sucesso mantém o corpo plano de propósito: é contrato com o front, que lê
    // `ok`/`label`/`latency_ms` na raiz (src/hooks/admin/useIntegrationConnections.ts:136).
    // Só o envelope de ERRO foi padronizado (AGENTS §7), e esse o front não lê —
    // `functions.invoke` já devolve erro em `error` para resposta não-2xx.
    return new Response(
      JSON.stringify({ ok: status === "success", status, latency_ms, error, label: c.label, kind: c.kind }),
      { headers: { ...corsHeaders, "Content-Type": "application/json", "X-Request-Id": ctx.requestId } },
    );
  } catch (e) {
    console.error('test-integration-connection error:', e);
    return errorEnvelope("INTERNAL_ERROR", e instanceof Error ? e.message : "Unknown error", {
      requestId: ctx.requestId,
    });
  }
}));
