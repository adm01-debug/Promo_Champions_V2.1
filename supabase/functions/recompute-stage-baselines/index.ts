import { getCorsHeaders } from "../_shared/cors.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { errorEnvelope, jsonResponse } from "../_shared/http-envelope.ts";
import { selecionaAmostra } from "./janela.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function toRow(stage: string, segment: string, ownerId: string | null, hours: number[]) {
  const days = hours.map((h) => h / 24).sort((a, b) => a - b);
  const avgDays = days.reduce((s, n) => s + n, 0) / days.length;
  const now = new Date().toISOString();
  return {
    stage,
    segment,
    owner_id: ownerId,
    p50_hours: Number(percentile(hours, 50).toFixed(2)),
    p75_hours: Number(percentile(hours, 75).toFixed(2)),
    p90_hours: Number(percentile(hours, 90).toFixed(2)),
    avg_days: Number(avgDays.toFixed(2)),
    median_days: Number(percentile(days, 50).toFixed(2)),
    p75_days: Number(percentile(days, 75).toFixed(2)),
    sample_size: hours.length,
    computed_at: now,
    calculated_at: now,
  };
}

Deno.serve(withRequestId("recompute-stage-baselines", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Varredura do historico de toda a equipe — restrito a admin/manager.
    // Job interno do pg_cron chega com apikey + X-Cron-Secret, sem JWT: exigir
    // JWT fazia o agendamento responder 401 e a automacao nunca rodar. Chamada
    // humana continua exigindo JWT + papel privilegiado.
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
      } catch (authErr) {
        const msg = authErr instanceof UnauthorizedError ? authErr.message : "unauthorized";
        return errorEnvelope("UNAUTHORIZED", msg, { requestId: ctx.requestId });
      }
    }
    const { data: isPrivileged, error: roleError } = cronCall
      ? { data: true, error: null }
      : await caller!.client.rpc(
          "is_admin_or_manager" as never,
          { _user_id: caller!.userId } as never,
        );
    if (roleError) throw roleError;
    if (!isPrivileged) {
      return errorEnvelope("FORBIDDEN", "apenas admin/manager", {
        requestId: ctx.requestId,
      });
    }

    // Bypass de RLS necessario: baselines cobrem historico de toda a equipe.
    const supabase = getServiceClient(
      "baselines de velocidade cobrem historico de estagios de toda a equipe",
    );

    // A janela deixou de ser filtro de SQL: ela é escolhida por estágio em
    // janela.ts, sobre `exited_at` (ver o comentário de lá — filtrar por
    // `entered_at` esvaziava a amostra e, em cascata, os alertas de deal preso).
    // ORDER antes do LIMIT: sem order o Postgres devolve linhas arbitrárias —
    // o corte em 50k precisa ser determinístico (as transições que fecharam
    // mais recentemente, que são as relevantes para o baseline).
    const { data: transitions, error } = await supabase
      .from("deal_stage_transitions")
      .select("sale_id, to_stage, duration_hours, exited_at")
      .not("duration_hours", "is", null)
      .order("exited_at", { ascending: false })
      .limit(50000);

    if (error) throw error;

    // Mapa sale -> auth_user_id do vendedor, para baselines por dono.
    const saleIds = [
      ...new Set((transitions ?? []).map((t: { sale_id: string }) => t.sale_id)),
    ];
    const ownerBySale = new Map<string, string | null>();
    if (saleIds.length) {
      // O embed many-to-one devolve OBJETO em runtime; o tipo gerado declara array.
      type SaleRow = {
        id: string;
        salespeople?: { auth_user_id?: string | null } | { auth_user_id?: string | null }[] | null;
      };
      const sales = await chunkedIn<SaleRow>(
        saleIds,
        (chunk) =>
          supabase
            .from("sales")
            .select("id, salesperson_id, salespeople:salesperson_id(auth_user_id)")
            .in("id", chunk),
        { maxConcurrency: 4, label: "recompute-stage-baselines.sales" },
      );
      for (const s of sales) {
        const sp = s.salespeople;
        const owner = Array.isArray(sp) ? sp[0]?.auth_user_id : sp?.auth_user_id;
        ownerBySale.set(s.id, owner ?? null);
      }
    }

    type Amostra = { dur: number; exited_at: string | null };
    const byStage = new Map<string, Amostra[]>();
    const byStageOwner = new Map<string, Amostra[]>();
    for (const t of transitions || []) {
      const dur = Number(t.duration_hours);
      if (!isFinite(dur) || dur < 0) continue;
      const amostra: Amostra = { dur, exited_at: t.exited_at };
      if (!byStage.has(t.to_stage)) byStage.set(t.to_stage, []);
      byStage.get(t.to_stage)!.push(amostra);
      const owner = ownerBySale.get(t.sale_id) ?? null;
      if (owner) {
        const key = `${t.to_stage}|${owner}`;
        if (!byStageOwner.has(key)) byStageOwner.set(key, []);
        byStageOwner.get(key)!.push(amostra);
      }
    }

    const agoraMs = Date.now();
    const horasDaJanela = (arr: Amostra[]) => {
      const { janelaDias, usadas } = selecionaAmostra(arr, agoraMs);
      return { janelaDias, horas: usadas.map((a) => a.dur).sort((a, b) => a - b) };
    };

    const upserts: Array<Record<string, unknown>> = [];
    // Janela usada por estágio: vai na resposta para quem clicou saber que
    // amostra sustenta o baseline (e que ela pode ser antiga).
    const janelas: Record<string, number | null> = {};
    for (const [stage, arr] of byStage.entries()) {
      const { janelaDias, horas } = horasDaJanela(arr);
      if (!horas.length) continue;
      janelas[stage] = janelaDias;
      upserts.push(toRow(stage, "all", null, horas));
    }
    for (const [key, arr] of byStageOwner.entries()) {
      const sep = key.indexOf("|");
      const stage = key.slice(0, sep);
      const owner = key.slice(sep + 1);
      const { horas } = horasDaJanela(arr);
      if (!horas.length) continue;
      upserts.push(toRow(stage, `owner:${owner}`, owner, horas));
    }

    if (upserts.length) {
      const { error: upErr } = await supabase
        .from("stage_velocity_baselines")
        .upsert(upserts, { onConflict: "stage,segment" });
      if (upErr) throw upErr;
    }

    return jsonResponse(
      { baselines: upserts.length, estagios: Object.keys(janelas).length, janelas },
      { requestId: ctx.requestId },
    );
  } catch (e) {
    ctx.log("error", "recompute_falhou", { error: e instanceof Error ? e.message : String(e) });
    return errorEnvelope("INTERNAL_ERROR", "falha ao recalcular baselines", {
      requestId: ctx.requestId,
    });
  }
}));
