import { getCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { withRequestId } from "../_shared/request-id.ts";
import { getStageProbabilities } from "../_shared/stage-probabilities.ts";
import { toBusinessMonthStart, toBusinessMonthEnd } from "../_shared/business-date.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { OPEN_SALE_STATUSES_QUERY } from "../_shared/sale-statuses.ts";

Deno.serve(withRequestId("snapshot-forecast", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";

    // Job do pg_cron chega com apikey + X-Cron-Secret, sem JWT: exigir JWT fazia
    // o agendamento responder 401 e o snapshot horario nunca rodar. Chamada
    // humana continua exigindo JWT.
    const serviceClient = getServiceClient(
      "snapshot-forecast: ler o segredo do cron que autoriza o job interno do pg_cron",
    );
    const cronCall = await isAuthorizedCronRequest(req, async () => {
      const { data } = await serviceClient
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      return (data?.value as string) ?? null;
    });

    const supabase = cronCall
      ? serviceClient
      : createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_ANON_KEY")!,
          { global: { headers: { Authorization: authHeader } } },
        );

    if (!cronCall) {
      const token = authHeader.replace("Bearer ", "");
      const { data: authData, error: authErr } = await supabase.auth.getUser(token);
      if (authErr || !authData?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const body = await req.json().catch(() => ({}));
    const today = new Date();
    const periodStart =
      body.period_start ??
      toBusinessMonthStart(today);
    const periodEnd =
      body.period_end ??
      toBusinessMonthEnd(today);
    const source = body.source ?? "weighted";

    const { data: sales, error: salesErr } = await supabase
      .from("sales")
      .select("id, amount, stage, salesperson_id, status")
      // "in_progress" nao existe no CHECK e lead/qualified/proposal/
      // prospecting ficavam fora do snapshot de forecast.
      .in("status", [...OPEN_SALE_STATUSES_QUERY])
      .eq("eh_teste", false)
      .limit(10000);
    if (salesErr) throw salesErr;

    const grouped = new Map<
      string,
      {
        owner_id: string | null;
        forecast_amount: number;
        forecast_deals: number;
        weighted_amount: number;
        commit_amount: number;
        best_case_amount: number;
      }
    >();

    // Pesos por estágio vêm de public.stage_probabilities
    const stageProbs = await getStageProbabilities(supabase);

    for (const s of sales ?? []) {
      const owner = s.salesperson_id ?? "unassigned";
      const w = stageProbs[(s.stage ?? "").toLowerCase()] ?? 0.1;
      const amount = Number(s.amount ?? 0);
      const g = grouped.get(owner) ?? {
        owner_id: s.salesperson_id ?? null,
        forecast_amount: 0,
        forecast_deals: 0,
        weighted_amount: 0,
        commit_amount: 0,
        best_case_amount: 0,
      };
      g.forecast_amount += amount;
      g.forecast_deals += 1;
      g.weighted_amount += amount * w;
      if (w >= 0.6) g.commit_amount += amount;
      if (w >= 0.4) g.best_case_amount += amount;
      grouped.set(owner, g);
    }

    const rows = Array.from(grouped.values()).map((g) => ({
      ...g,
      period_start: periodStart,
      period_end: periodEnd,
      source,
    }));

    if (rows.length === 0) {
      return new Response(JSON.stringify({ inserted: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: insErr, data: inserted } = await supabase
      .from("forecast_snapshots")
      .insert(rows)
      .select("id");
    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({ inserted: inserted?.length ?? 0, period_start: periodStart, period_end: periodEnd }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error('snapshot-forecast error:', e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
