import { getCorsHeaders } from "../_shared/cors.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getServiceClient, getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getStageProbabilities } from "../_shared/stage-probabilities.ts";
import {
  isLostSaleStatus,
  isOpenSaleStatus,
  isWonSaleStatus,
} from "../_shared/sale-statuses.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";



// Baseline por estágio — fonte única public.stage_probabilities (0-1),
// convertida para a escala 0-100 usada no blend.
let stageBaseline: Record<string, number> = {};
const baseline = (stage: string): number => (stageBaseline[stage] ?? 0.2) * 100;

interface SaleRow {
  id: string;
  status: string;
  amount: number | null;
  salesperson_id: string | null;
  category: string | null;
  created_at: string;
  updated_at: string;
}

// Classificação de status vem de _shared/sale-statuses.ts. A versão local
// omitia 'closed' do conjunto "ganha" — e o sync Bitrix24 grava ganho como
// 'won' OU 'closed' (86 vendas assim no banco em 01/12/2026). Com o buraco,
// essas 86 vendas GANHAS caíam no balde de negócio ABERTO e ganhavam linha em
// deal_probability_scores como se ainda estivessem em disputa.
const isWon = isWonSaleStatus;
const isLost = isLostSaleStatus;
const isOpen = isOpenSaleStatus;

function blendProbability(baseline: number, winRate: number, confidence: number): number {
  // calibrated = baseline*0.3 + winRate*0.7*confidence + baseline*(1-confidence)*0.7
  const w = baseline * 0.3 + winRate * 0.7 * confidence + baseline * (1 - confidence) * 0.7;
  return Math.max(0, Math.min(100, Math.round(w * 100) / 100));
}

Deno.serve(withRequestId("calibrate-win-probability", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return errorEnvelope("BAD_REQUEST", "method_not_allowed", {
      status: 405,
      requestId: ctx.requestId,
    });
  }

  try {
    // Job interno do pg_cron chega com apikey + X-Cron-Secret, sem JWT: exigir
    // JWT fazia o agendamento responder 401 e a automacao nunca rodar. Chamada
    // humana continua exigindo JWT + papel privilegiado.
    const serviceClient = getServiceClient(
      "calibrate-win-probability: ler o segredo do cron que autoriza o job interno do pg_cron",
    );
    const cronCall = await isAuthorizedCronRequest(req, async () => {
      const { data } = await serviceClient
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      return (data?.value as string) ?? null;
    });
    const caller = cronCall ? null : await getUserClient(req);
    const { data: isManager, error: roleError } = cronCall
      ? { data: true, error: null }
      : await caller!.client.rpc(
          "is_admin_or_manager" as never,
          { _user_id: caller!.userId } as never,
        );
    if (roleError) throw roleError;
    if (!isManager) {
      return errorEnvelope("FORBIDDEN", "apenas admin/manager", {
        requestId: ctx.requestId,
      });
    }

    // Bypass de RLS deliberado: a calibracao agrega vendas de TODOS os
    // vendedores para recalcular a probabilidade por estagio, entao o client do
    // usuario nao serve. Autorizacao ja foi feita acima (cron secret ou
    // is_admin_or_manager).
    const supabase = getServiceClient(
      "calibrate-win-probability: agregar vendas de todos os vendedores no recalculo da probabilidade",
    );

    stageBaseline = await getStageProbabilities(supabase);

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const lookbackDays = body.lookback_days ?? 180;
    const minSample = body.min_sample ?? 5;

    const since = new Date(Date.now() - lookbackDays * 86400000).toISOString();
    const { data: sales, error } = await supabase
      .from("sales")
      .select("id, status, amount, salesperson_id, category, created_at, updated_at")
      .gte("updated_at", since)
      .limit(50000);
    if (error) throw error;

    const all = (sales ?? []) as SaleRow[];
    const closed = all.filter((s) => isWon(s.status) || isLost(s.status));
    const open = all.filter((s) => isOpen(s.status));

    // Aggregate win rates by scope×stage
    type Bucket = { won: number; lost: number };
    const groups: Record<string, Bucket> = {};
    const key = (scope: string, value: string | null, stage: string) => `${scope}|${value ?? "_"}|${stage}`;

    for (const s of closed) {
      const stage = s.status;
      const isW = isWon(stage);
      const cat = s.category ?? null;
      const owner = s.salesperson_id ?? null;
      const buckets = [
        key("global", null, stage),
        key("owner", owner, stage),
        key("segment", cat, stage),
        key("source", cat, stage), // proxy when no source field
      ];
      for (const k of buckets) {
        if (!groups[k]) groups[k] = { won: 0, lost: 0 };
        if (isW) groups[k].won++;
        else groups[k].lost++;
      }
    }

    const calibrationRows = Object.entries(groups).map(([k, b]) => {
      const [scope, scope_value_raw, stage] = k.split("|");
      const sample = b.won + b.lost;
      const winRate = sample > 0 ? (b.won / sample) * 100 : 0;
      const confidence = Math.min(sample / 30, 1);
      const base = baseline(stage);
      const calibrated = sample >= minSample ? blendProbability(base, winRate, confidence) : base;
      return {
        scope,
        scope_value: scope_value_raw === "_" ? null : scope_value_raw,
        stage,
        historical_win_rate: Math.round(winRate * 100) / 100,
        sample_size: sample,
        confidence: Math.round(confidence * 100) / 100,
        calibrated_probability: calibrated,
        baseline_probability: base,
        calculated_at: new Date().toISOString(),
      };
    });

    if (calibrationRows.length > 0) {
      const { error: upErr } = await supabase
        .from("win_probability_calibrations")
        .upsert(calibrationRows, { onConflict: "scope,scope_value,stage" });
      if (upErr) throw upErr;
    }

    // Build lookup maps
    const calMap: Record<string, typeof calibrationRows[number]> = {};
    for (const c of calibrationRows) calMap[`${c.scope}|${c.scope_value ?? "_"}|${c.stage}`] = c;

    const now = Date.now();
    const dealScores = open.map((s) => {
      const stage = s.status;
      const base = baseline(stage);
      const owner = s.salesperson_id ?? null;
      const cat = s.category ?? null;

      const ownerCal = calMap[`owner|${owner ?? "_"}|${stage}`];
      const segCal = calMap[`segment|${cat ?? "_"}|${stage}`];
      const srcCal = calMap[`source|${cat ?? "_"}|${stage}`];
      const globCal = calMap[`global|_|${stage}`];

      const ownerAdj = ownerCal ? (ownerCal.calibrated_probability - base) * ownerCal.confidence : 0;
      const segmentAdj = segCal ? (segCal.calibrated_probability - base) * segCal.confidence * 0.5 : 0;
      const sourceAdj = srcCal ? (srcCal.calibrated_probability - base) * srcCal.confidence * 0.3 : 0;

      const ageDays = (now - new Date(s.updated_at).getTime()) / 86400000;
      const recencyAdj = ageDays <= 30 ? 5 : ageDays > 90 ? -10 : 0;

      const globalCal = globCal?.calibrated_probability ?? base;
      const calibrated = Math.max(1, Math.min(99,
        globalCal + ownerAdj + segmentAdj + sourceAdj + recencyAdj
      ));
      const confidence = Math.min(
        ((ownerCal?.confidence ?? 0) + (segCal?.confidence ?? 0) + (globCal?.confidence ?? 0)) / 3,
        1
      );

      return {
        sale_id: s.id,
        raw_probability: base,
        calibrated_probability: Math.round(calibrated * 100) / 100,
        confidence: Math.round(confidence * 100) / 100,
        factors: {
          stage_baseline: base,
          global_calibrated: globalCal,
          owner_adj: Math.round(ownerAdj * 100) / 100,
          segment_adj: Math.round(segmentAdj * 100) / 100,
          source_adj: Math.round(sourceAdj * 100) / 100,
          recency_adj: recencyAdj,
        },
        calculated_at: new Date().toISOString(),
      };
    });

    if (dealScores.length > 0) {
      // Insert fresh snapshot per run
      const { error: dsErr } = await supabase.from("deal_probability_scores").insert(dealScores);
      if (dsErr) throw dsErr;
    }

    return new Response(
      JSON.stringify({
        ok: true,
        calibrations_written: calibrationRows.length,
        deal_scores_written: dealScores.length,
        closed_sample: closed.length,
        open_deals: open.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", "unauthorized", {
        requestId: ctx.requestId,
      });
    }
    ctx.log("error", "calibracao_falhou", {
      error: e instanceof Error ? e.message : String(e),
    });
    return errorEnvelope("INTERNAL_ERROR", "falha ao calibrar probabilidades", {
      requestId: ctx.requestId,
    });
  }
}));
