import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  EntradaEmailEngagementScorer,
  lerEntradaInterna,
} from "../_shared/entrada-interna.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

interface Body {
  sale_ids?: string[];
  recompute_all?: boolean;
}

function tierFor(score: number): "cold" | "warm" | "hot" | "champion" {
  if (score >= 75) return "champion";
  if (score >= 50) return "hot";
  if (score >= 25) return "warm";
  return "cold";
}

Deno.serve(withRequestId("email-engagement-scorer", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Recalcula scores de engajamento de sales de toda a equipe — exige
    // Job interno do pg_cron chama com apikey + X-Cron-Secret, sem JWT de
    // usuario: exigi-lo fazia o agendamento responder 401 e a automacao nunca
    // rodar. Chamada humana continua exigindo JWT + papel privilegiado.
    const serviceClient = getServiceClient("job interno agendado: le apenas o segredo compartilhado do cron");
    const cronCall = await isAuthorizedCronRequest(req, async () => {
      const { data } = await serviceClient
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      return (data?.value as string) ?? null;
    });
    let caller: Awaited<ReturnType<typeof getUserClient>> | null = null;
    if (!cronCall) {
      try {
        caller = await getUserClient(req);
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw error;
      }
    }
    // A rotina agendada ja se autenticou pelo segredo e nao tem usuario.
    const { data: isPrivileged, error: roleError } = cronCall
      ? { data: true, error: null }
      : await caller!.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller!.userId } as never,
      );
    if (roleError) throw roleError;
    if (!isPrivileged) {
      return new Response(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Bypass de RLS necessário: recomputa scores de sales de toda a equipe.
    const admin = getServiceClient(
      "recalculo de engajamento cobre tracking events de toda a equipe",
    );

    const entrada = await lerEntradaInterna(req, EntradaEmailEngagementScorer, {
      requestId: ctx.requestId,
      corsHeaders,
    });
    if (!entrada.ok) return entrada.resposta;
    const body: Body = entrada.dados;

    const since = new Date(Date.now() - 90 * 86400000).toISOString();

    let saleIds: string[] = body.sale_ids ?? [];
    if (body.recompute_all || saleIds.length === 0) {
      const { data: rows } = await admin
        .from("email_tracking_events")
        .select("sale_id")
        .gte("tracked_at", since)
        .not("sale_id", "is", null)
        .limit(5000);
      saleIds = Array.from(new Set((rows ?? []).map((r: { sale_id: string }) => r.sale_id))).slice(0, 500);
    }

    const tierCounts = { cold: 0, warm: 0, hot: 0, champion: 0 };

    // Batch-fetch ALL events for ALL saleIds in one round-trip (was N queries)
    const allEvents = await chunkedIn<{ sale_id: string; event_type: string; tracked_at: string }>(
      saleIds,
      (chunk) =>
        admin
          .from("email_tracking_events")
          .select("sale_id, event_type, tracked_at")
          .in("sale_id", chunk)
          .gte("tracked_at", since)
          .order("tracked_at", { ascending: true }),
      { parallel: true, label: "email-engagement-scorer.events" },
    );

    // Group events by sale_id in memory
    const eventsBySaleId = new Map<string, Array<{ event_type: string; tracked_at: string }>>();
    for (const ev of allEvents) {
      const bucket = eventsBySaleId.get(ev.sale_id) ?? [];
      bucket.push({ event_type: ev.event_type, tracked_at: ev.tracked_at });
      eventsBySaleId.set(ev.sale_id, bucket);
    }

    // Compute scores in memory — no DB calls inside the loop
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const upsertRows = [];
    for (const saleId of saleIds) {
      const ev = eventsBySaleId.get(saleId) ?? [];
      const sent = ev.filter((e) => e.event_type === "sent").length;
      const opens = ev.filter((e) => e.event_type === "opened").length;
      const clicks = ev.filter((e) => e.event_type === "clicked").length;
      const replies = ev.filter((e) => e.event_type === "replied").length;

      const openRate = sent > 0 ? (opens / sent) * 100 : 0;
      const clickRate = sent > 0 ? (clicks / sent) * 100 : 0;
      const replyRate = sent > 0 ? (replies / sent) * 100 : 0;

      let avgResp: number | null = null;
      const sentTimes = ev.filter((e) => e.event_type === "sent").map((e) => new Date(e.tracked_at).getTime());
      const replyTimes = ev.filter((e) => e.event_type === "replied").map((e) => new Date(e.tracked_at).getTime());
      if (sentTimes.length && replyTimes.length) {
        const diffs: number[] = [];
        for (const r of replyTimes) {
          const prevSent = sentTimes.filter((s) => s < r).pop();
          if (prevSent) diffs.push((r - prevSent) / 60000);
        }
        if (diffs.length) avgResp = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
      }

      const last = ev[ev.length - 1];
      const recencyDays = last
        ? Math.floor((nowMs - new Date(last.tracked_at).getTime()) / 86400000)
        : 90;

      const recencyBonus = Math.max(0, 100 - (recencyDays / 30) * 100);
      const rawScore = openRate * 0.25 + clickRate * 0.30 + replyRate * 0.35 + recencyBonus * 0.10;
      const score = Math.max(0, Math.min(100, Math.round(rawScore)));
      const tier = tierFor(score);
      tierCounts[tier] += 1;

      upsertRows.push({
        sale_id: saleId,
        score,
        tier,
        open_rate: Number(openRate.toFixed(2)),
        click_rate: Number(clickRate.toFixed(2)),
        reply_rate: Number(replyRate.toFixed(2)),
        avg_response_minutes: avgResp,
        recency_days: recencyDays,
        total_sent: sent,
        total_opens: opens,
        total_clicks: clicks,
        total_replies: replies,
        last_calculated_at: nowIso,
      });
    }

    // Single batch upsert for all scores (was N upserts)
    let updated = 0;
    if (upsertRows.length > 0) {
      const { error } = await admin
        .from("email_engagement_scores")
        .upsert(upsertRows, { onConflict: "sale_id" });
      if (error) throw new Error(`email_engagement_scores: ${error.message}`);
      updated = upsertRows.length;
    }

    return new Response(
      JSON.stringify({ ok: true, updated, by_tier: tierCounts, total_processed: saleIds.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error('email-engagement-scorer error:', e);
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
