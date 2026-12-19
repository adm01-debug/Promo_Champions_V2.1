import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { decidirDonoDoAgendamento } from "./owner-guard.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function nextOccurrence(dow: number, hour: number, tz = "America/Sao_Paulo"): Date {
  const now = new Date();
  // Compute current dow/hour in target tz
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "2-digit", hour12: false }).formatToParts(now);
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const curDow = map[wd] ?? 0;
  const curHour = parseInt(parts.find((p) => p.type === "hour")?.value ?? "0", 10);

  let dayDiff = (dow - curDow + 7) % 7;
  if (dayDiff === 0 && hour <= curHour) dayDiff = 7;
  const target = new Date(now.getTime() + dayDiff * 86400000);
  // approximate target hour in UTC - shift by -3h for São Paulo (BRT, no DST anymore)
  target.setUTCHours(hour + 3, 0, 0, 0);
  return target;
}

Deno.serve(withRequestId("schedule-optimal-send", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    let callerCtx: Awaited<ReturnType<typeof getUserClient>>;
    try {
      callerCtx = await getUserClient(req);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      throw e;
    }
    const userId = callerCtx.userId;

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const body = await req.json();
    const { sale_id, channel, payload, force_now } = body as { sale_id: string; channel: string; payload: Record<string, unknown>; force_now?: boolean };

    if (!sale_id || !channel || !payload) {
      return new Response(JSON.stringify({ error: "sale_id, channel, payload required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let scheduledFor: Date;
    let source: "profile" | "global" | "manual" = "manual";
    let confidence = 0;

    if (force_now) {
      scheduledFor = new Date();
    } else {
      const { data: profile } = await admin.from("send_time_profiles").select("confidence, best_dow, best_hour").eq("sale_id", sale_id).maybeSingle();
      if (profile && profile.confidence > 0) {
        scheduledFor = nextOccurrence(profile.best_dow, profile.best_hour);
        source = "profile";
        confidence = Number(profile.confidence);
      } else {
        const { data: g } = await admin.rpc("get_global_send_time_stats");
        const stats = Array.isArray(g) && g[0] ? g[0] : { best_hour: 10, best_dow: 2 };
        scheduledFor = nextOccurrence(stats.best_dow, stats.best_hour);
        source = "global";
      }
    }

    // Verificar quem é o DONO da venda antes de enfileirar o envio. A leitura usa
    // o service client de propósito: com o client do usuário, um simples
    // `select id from sales` devolvia linha para gestor, closer e SDR designados
    // (policies de `sales`), ou seja, provava visibilidade e não propriedade.
    // Ver owner-guard.ts.
    const { data: venda } = await admin
      .from("sales")
      .select("id, salesperson_id")
      .eq("id", sale_id)
      .maybeSingle();

    let donoAuthId: string | null = null;
    if (venda?.salesperson_id) {
      const { data: dono } = await admin
        .from("salespeople")
        .select("auth_user_id")
        .eq("id", venda.salesperson_id)
        .maybeSingle();
      donoAuthId = dono?.auth_user_id ?? null;
    }

    // Papel do chamador lido em user_roles (mesma leitura das outras functions
    // privilegiadas), e não via RLS, que é justamente o que confundia as duas
    // coisas aqui.
    const { data: papeis } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .in("role", ["admin", "manager"])
      .limit(1);

    const decisao = decidirDonoDoAgendamento({
      chamadorAuthId: userId,
      ehGestor: Array.isArray(papeis) && papeis.length > 0,
      venda: { existe: Boolean(venda), donoAuthId },
    });
    if (!decisao.permitido) {
      return new Response(JSON.stringify({ error: "not_found_or_unauthorized" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const { data: inserted, error } = await admin.from("scheduled_sends").insert({
      owner_id: decisao.ownerId,
      sale_id, channel, payload,
      scheduled_for: scheduledFor.toISOString(),
      optimization_source: source,
    }).select().single();

    if (error) throw error;

    return new Response(JSON.stringify({
      id: inserted.id,
      scheduled_for: scheduledFor.toISOString(),
      source, confidence,
    }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error('schedule-optimal-send error:', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
