import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isAuthorizedCronJob } from "../_shared/cron-job-auth.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { errorEnvelope, jsonResponse } from "../_shared/http-envelope.ts";
import { OPEN_SALE_STATUSES } from "../_shared/sale-statuses.ts";



const RECOMMENDATIONS: Record<string, string> = {
  lead: "Qualifique rapidamente: defina BANT e marque uma discovery call.",
  prospecting: "Faça follow-up multicanal e identifique a dor principal.",
  qualified: "Apresente solução personalizada e mapeie comitê de compra.",
  proposal: "Confirme objeções pendentes e proponha próxima reunião com decisor.",
  negotiation: "Faça concessões mensuráveis e estabeleça prazo de fechamento.",
  contract: "Acompanhe assinatura e remova bloqueios jurídicos/financeiros.",
};

const DEFAULT_RECOMMENDATION = "Reengaje o stakeholder principal e defina próxima etapa concreta com data.";

// Lente desta superfície ("Deals Presos"): tempo no estágio vs baseline p75/p90.
// Não é a definição canônica de risco (health < 50) — docs/DEAL_RISK_CRITERIA.md
function classify(hours: number, p75: number, p90: number): "watch" | "stuck" | "critical" {
  if (p90 > 0 && hours >= p90 * 1.25) return "critical";
  if (p75 > 0 && hours >= p75) return "stuck";
  return "watch";
}

Deno.serve(withRequestId("detect-stuck-deals", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Varredura de todos os deals abertos + escrita em deal_velocity_alerts
    // de outros usuários: restrito ao pg_cron/service_role e a admin/manager.
    const interno = await isAuthorizedCronJob(
      req,
      getServiceClient("job interno agendado: le apenas o segredo do cron"),
    );
    if (!interno) {
      const caller = await getUserClient(req);
      const { data: isManager, error: roleError } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never,
      );
      if (roleError) throw roleError;
      if (!isManager) {
        return errorEnvelope("FORBIDDEN", "apenas admin/manager", {
          requestId: ctx.requestId,
        });
      }
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: baselines, error: blErr } = await supabase
      .from("stage_velocity_baselines")
      .select("stage, p75_hours, p90_hours")
      .eq("segment", "all");
    if (blErr) throw blErr;

    const baselineMap = new Map<string, { p75: number; p90: number }>();
    for (const b of baselines || []) {
      baselineMap.set(b.stage, { p75: Number(b.p75_hours), p90: Number(b.p90_hours) });
    }

    // `exited_at IS NULL` é "está neste estágio agora" — mas quando a venda
    // termina nenhuma transição nova fecha a última, então a linha de um
    // negócio ganho/perdido/cancelado fica aberta para sempre. Medido em
    // 01/12/2026 no banco oficial: 957 transições abertas, 825 delas em status
    // encerrado (won 464, cancelled 172, lost 103, closed 86). Sem este filtro
    // a tela "Deals Presos" alertaria sobre venda JÁ GANHA parada há 2 anos.
    // OPEN_SALE_STATUSES é a lista canônica (_shared/sale-statuses.ts) e `.in`
    // também exclui status NULL, de forma explícita.
    const { data: openTransitions, error: trErr } = await supabase
      .from("deal_stage_transitions")
      .select("sale_id, to_stage, entered_at")
      .is("exited_at", null)
      .in("to_stage", [...OPEN_SALE_STATUSES])
      .limit(5000);
    if (trErr) throw trErr;

    const now = Date.now();
    const upserts: Array<Record<string, unknown>> = [];
    // Estágio sem baseline não é "nada travado": é falta de evidência. Contar
    // separadamente, porque antes isso saía como `alerts: 0` e a tela dizia
    // "atualizado" com a tabela vazia.
    const semBaseline = new Set<string>();

    for (const t of openTransitions || []) {
      const hoursInStage = (now - new Date(t.entered_at).getTime()) / 3_600_000;
      const bl = baselineMap.get(t.to_stage) || { p75: 0, p90: 0 };
      const severity = classify(hoursInStage, bl.p75, bl.p90);
      if (severity === "watch" && bl.p75 === 0) {
        semBaseline.add(t.to_stage);
        continue;
      }

      upserts.push({
        sale_id: t.sale_id,
        current_stage: t.to_stage,
        hours_in_stage: Number(hoursInStage.toFixed(1)),
        baseline_p75: bl.p75,
        baseline_p90: bl.p90,
        severity,
        recommendation: RECOMMENDATIONS[t.to_stage.toLowerCase()] || DEFAULT_RECOMMENDATION,
        detected_at: new Date().toISOString(),
      });
    }

    if (upserts.length) {
      const { error: upErr } = await supabase
        .from("deal_velocity_alerts")
        .upsert(upserts, { onConflict: "sale_id" });
      if (upErr) throw upErr;
    }

    // Alerta é foto do agora: sem esta limpeza a linha de um negócio que foi
    // fechado (ou destravou) ficaria na tela para sempre, porque o upsert só
    // escreve e nunca remove.
    const vigentes = new Set(upserts.map((u) => u.sale_id as string));
    const { data: existentes, error: exErr } = await supabase
      .from("deal_velocity_alerts")
      .select("sale_id");
    if (exErr) throw exErr;
    const obsoletos = (existentes || [])
      .map((a: { sale_id: string }) => a.sale_id)
      .filter((id: string) => !vigentes.has(id));
    // chunkedIn e nao `.in()` cru: URL do PostgREST estoura acima de ~200 UUIDs
    // (regra do _shared/chunked_in_lint_test.ts).
    await chunkedIn<{ sale_id: string }>(
      obsoletos,
      (chunk) => supabase.from("deal_velocity_alerts").delete().in("sale_id", chunk),
      { label: "detect-stuck-deals.limpeza" },
    );

    return jsonResponse({
      alerts: upserts.length,
      avaliados: (openTransitions || []).length,
      removidos: obsoletos.length,
      estagios_sem_baseline: [...semBaseline].sort(),
    }, { requestId: ctx.requestId });
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", e.message, { requestId: ctx.requestId });
    }
    ctx.log("error", "detect_falhou", { error: e instanceof Error ? e.message : String(e) });
    return errorEnvelope("INTERNAL_ERROR", "falha ao detectar deals presos", {
      requestId: ctx.requestId,
    });
  }
}));
