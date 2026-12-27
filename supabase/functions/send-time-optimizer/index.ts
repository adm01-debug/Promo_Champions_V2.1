import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

interface OpenEvent {
  tracked_at: string;
  sale_id: string | null;
}

function wilsonLowerBound(positives: number, total: number): number {
  if (total === 0) return 0;
  const z = 1.96;
  const phat = positives / total;
  const denom = 1 + (z * z) / total;
  const center = phat + (z * z) / (2 * total);
  const margin = z * Math.sqrt((phat * (1 - phat) + (z * z) / (4 * total)) / total);
  return Math.max(0, Math.min(1, (center - margin) / denom));
}

function aggregate(events: OpenEvent[]) {
  const tz = "America/Sao_Paulo";
  const hourBuckets = new Array(24).fill(0);
  const dowBuckets = new Array(7).fill(0);
  for (const e of events) {
    const d = new Date(e.tracked_at);
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour12: false, weekday: "short", hour: "2-digit",
    }).formatToParts(d);
    const hour = parseInt(fmt.find((p) => p.type === "hour")?.value ?? "0", 10);
    const wd = fmt.find((p) => p.type === "weekday")?.value ?? "Sun";
    const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    hourBuckets[hour]++;
    dowBuckets[map[wd] ?? 0]++;
  }
  let bestHour = 10, hMax = -1;
  hourBuckets.forEach((v, i) => { if (v > hMax) { hMax = v; bestHour = i; } });
  let bestDow = 2, dMax = -1;
  dowBuckets.forEach((v, i) => { if (v > dMax) { dMax = v; bestDow = i; } });
  return { hourBuckets, dowBuckets, bestHour, bestDow };
}

Deno.serve(withRequestId("send-time-optimizer", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    // Recalcula perfis de melhor horário de sales de toda a equipe — exige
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

    // Bypass de RLS necessário: perfis cobrem tracking events de toda a equipe.
    const admin = getServiceClient(
      "otimizacao de horario cobre tracking events de toda a equipe",
    );
    const body = await req.json().catch(() => ({}));
    const { sale_ids, recompute_all } = body as { sale_ids?: string[]; recompute_all?: boolean };
    const since = new Date(Date.now() - 90 * 86400000).toISOString();

    let targets: string[] = [];
    if (sale_ids?.length) {
      targets = sale_ids;
    } else if (cronCall) {
      // O agendador manda so { scheduled_at }: recalcula quem abriu e-mail no periodo.
      const { data, error } = await admin
        .from("email_tracking_events")
        .select("sale_id")
        .in("event_type", ["open", "opened"])
        .gte("tracked_at", since)
        .not("sale_id", "is", null)
        .order("tracked_at", { ascending: false })
        .limit(5000);
      if (error) throw new Error(`email_tracking_events: ${error.message}`);
      targets = Array.from(new Set((data ?? []).map((r: { sale_id: string }) => r.sale_id))).slice(0, 500);
    } else if (recompute_all) {
      const { data } = await admin.from("sales").select("id").eq("eh_teste", false).limit(500);
      targets = (data ?? []).map((r: { id: string }) => r.id);
    } else {
      return new Response(JSON.stringify({ error: "sale_ids or recompute_all required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: globalStats } = await admin.rpc("get_global_send_time_stats");
    const fallback = Array.isArray(globalStats) && globalStats[0] ? globalStats[0] : { best_hour: 10, best_dow: 2, sample_size: 0 };

    let fallbacks = 0;
    const nowIso = new Date().toISOString();

    // Batch-fetch ALL open events for ALL targets in one round-trip (was N queries)
    const allEvents = await chunkedIn<OpenEvent>(
      targets,
      (chunk) =>
        admin
          .from("email_tracking_events")
          .select("tracked_at, sale_id")
          .in("sale_id", chunk)
          .in("event_type", ["open", "opened"])
          .gte("tracked_at", since),
      { parallel: true, label: "send-time-optimizer.events" },
    );

    // Group by sale_id in memory
    const eventsBySaleId = new Map<string, OpenEvent[]>();
    for (const ev of allEvents) {
      if (!ev.sale_id) continue;
      const bucket = eventsBySaleId.get(ev.sale_id) ?? [];
      bucket.push(ev);
      eventsBySaleId.set(ev.sale_id, bucket);
    }

    // Compute profiles in memory — no DB calls
    const upsertRows = [];
    for (const saleId of targets) {
      const list = eventsBySaleId.get(saleId) ?? [];
      const sample = list.length;

      let bestHour: number, bestDow: number, hourBuckets: number[], dowBuckets: number[], confidence: number;
      if (sample < 3) {
        bestHour = fallback.best_hour; bestDow = fallback.best_dow;
        hourBuckets = new Array(24).fill(0); dowBuckets = new Array(7).fill(0);
        confidence = 0;
        fallbacks++;
      } else {
        const agg = aggregate(list);
        bestHour = agg.bestHour; bestDow = agg.bestDow;
        hourBuckets = agg.hourBuckets; dowBuckets = agg.dowBuckets;
        const peak = Math.max(...hourBuckets);
        confidence = wilsonLowerBound(peak, sample);
      }

      upsertRows.push({
        sale_id: saleId,
        best_hour: bestHour,
        best_dow: bestDow,
        confidence,
        sample_size: sample,
        hour_distribution: hourBuckets,
        dow_distribution: dowBuckets,
        last_calculated_at: nowIso,
      });
    }

    // Single batch upsert for all profiles (was N upserts)
    let updated = 0;
    if (upsertRows.length > 0) {
      const { error } = await admin
        .from("send_time_profiles")
        .upsert(upsertRows, { onConflict: "sale_id" });
      if (error) throw new Error(`send_time_profiles: ${error.message}`);
      updated = upsertRows.length;
    }

    return new Response(JSON.stringify({ updated, fallbacks, total: targets.length }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error('send-time-optimizer error:', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
