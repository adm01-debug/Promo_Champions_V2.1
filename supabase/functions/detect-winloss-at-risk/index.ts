import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { OPEN_SALE_STATUSES } from "../_shared/sale-statuses.ts";
import { computeAtRiskDeals, type LossPattern, type OpenDeal } from "./scoring.ts";

// Lista branca de status ABERTO (_shared/sale-statuses.ts) em vez de excluir à
// mão: o `.not('status','in',...)` de antes listava só won/lost/completed, então
// 'closed' (86 vendas ganhas) e 'cancelled' (172) entravam como negócio aberto
// "em risco" — 390 linhas onde só 132 estão de fato abertas, medido no banco em
// 01/12/2026. `.in()` também exclui status NULL de forma explícita, em vez de
// deixar o NOT IN avaliar NULL e descartar calado.

interface RequestBody {
  force?: boolean;
  threshold?: number;
  limit?: number;
}

function log(event: string, data: Record<string, unknown>) {
  console.info(JSON.stringify({ fn: "detect-winloss-at-risk", event, ...data }));
}

Deno.serve(withRequestId("detect-winloss-at-risk", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startedAt = Date.now();

  try {
    // Read-only sobre win_loss_patterns e sales (RLS: SELECT liberado a
    // autenticados): o client do usuário já basta — nenhum dado além do que o
    // chamador pode ler diretamente é exposto.
    const caller = await getUserClient(req);

    let body: RequestBody = {};
    if (req.method === "POST") {
      try {
        const text = await req.text();
        if (text) body = JSON.parse(text) as RequestBody;
      } catch {
        body = {};
      }
    }
    const threshold = typeof body.threshold === "number" && body.threshold >= 0 && body.threshold <= 100
      ? body.threshold
      : 40;
    const limit = typeof body.limit === "number" && body.limit > 0 && body.limit <= 100
      ? body.limit
      : 20;

    const supabase = caller.client;

    const [{ data: patternsRaw, error: pErr }, { data: salesRaw, error: sErr }] = await Promise.all([
      supabase
        .from("win_loss_patterns")
        .select("pattern_type, label, outcome, frequency, win_rate, avg_cycle_days, avg_amount, confidence")
        .order("confidence", { ascending: false })
        .limit(100),
      supabase
        .from("sales")
        .select("id, client_name, amount, status, category, source, updated_at, created_at")
        .in("status", [...OPEN_SALE_STATUSES])
        .order("updated_at", { ascending: true })
        .limit(300),
    ]);

    if (pErr) log("patterns_error", { message: pErr.message });
    if (sErr) log("sales_error", { message: sErr.message });

    const patterns = (patternsRaw ?? []) as LossPattern[];
    const deals = (salesRaw ?? []) as OpenDeal[];

    const results = computeAtRiskDeals(deals, patterns, new Date(), { threshold, limit });

    log("computed", {
      total_patterns: patterns.length,
      total_deals_evaluated: deals.length,
      total_at_risk: results.length,
      top_score: results[0]?.risk_score ?? 0,
      threshold,
      duration_ms: Date.now() - startedAt,
    });

    return new Response(
      JSON.stringify({
        deals: results,
        total: results.length,
        meta: {
          patterns_used: patterns.length,
          deals_evaluated: deals.length,
          threshold,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", "unauthorized", {
        requestId: ctx.requestId,
      });
    }
    const message = e instanceof Error ? e.message : "unknown";
    log("error", { message, duration_ms: Date.now() - startedAt });
    // O detalhe fica no log estruturado; a resposta leva código opaco +
    // request_id (o chamador já trata 500 pelo `error` do supabase-js, então o
    // `deals: []` que ficava aqui nunca chegava ao hook).
    return errorEnvelope("INTERNAL_ERROR", "falha ao detectar risco", {
      requestId: ctx.requestId,
    });
  }
}));
