import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isAuthorizedCronJob } from "../_shared/cron-job-auth.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { OPEN_SALE_STATUSES_QUERY } from "../_shared/sale-statuses.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";

interface Stakeholder {
  dmu_role: string;
  influence_level: string | null;
  sentiment: string | null;
}

function avaliarComite(list: Stakeholder[]) {
  const roles = new Set(list.map((s) => s.dmu_role));

  let score = 0;
  const gaps: string[] = [];
  const risks: string[] = [];

  if (roles.has("decision_maker")) score += 30; else gaps.push("decision_maker");
  if (roles.has("economic_buyer")) score += 20; else gaps.push("economic_buyer");
  if (roles.has("champion")) score += 25; else gaps.push("champion");
  if (roles.has("influencer")) score += 10; else gaps.push("influencer");

  const blockers = list.filter((s) => s.dmu_role === "blocker");
  const blockerNeg = blockers.filter((s) => s.sentiment === "negative" && s.influence_level === "high");
  if (blockerNeg.length === 0) score += 15;
  else risks.push(`${blockerNeg.length} blocker(s) com alta influência e sentimento negativo`);

  if (list.length === 1) risks.push("Single-threaded: apenas 1 contato no comitê");
  if (list.length === 0) risks.push("Nenhum stakeholder mapeado");

  score = Math.max(0, Math.min(100, score));

  let tier: "weak" | "partial" | "strong" | "complete";
  if (score >= 90) tier = "complete";
  else if (score >= 65) tier = "strong";
  else if (score >= 35) tier = "partial";
  else tier = "weak";

  return { coverage_score: score, tier, gaps, risks, stakeholder_count: list.length };
}

// Uma consulta sem paginação para em 1000 linhas (teto do PostgREST).
async function lerTudo<T>(admin: SupabaseClient, tabela: string, colunas: string): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await admin.from(tabela).select(colunas).order("id").range(de, de + 999);
    if (error) throw error;
    linhas.push(...((data ?? []) as T[]));
    if ((data?.length ?? 0) < 1000) return linhas;
  }
}

// Lote do cron: só negócios abertos que já têm comitê mapeado ou cobertura
// calculada. Criar linha "fraca" para todo negócio sem stakeholder mudaria os
// indicadores do painel, que hoje só contam quem foi avaliado.
async function recalcularEmLote(admin: SupabaseClient) {
  const comites = new Map<string, Stakeholder[]>();
  for (
    const s of await lerTudo<Stakeholder & { sale_id: string }>(
      admin,
      "deal_stakeholders",
      "sale_id, dmu_role, influence_level, sentiment",
    )
  ) {
    comites.set(s.sale_id, [...(comites.get(s.sale_id) ?? []), s]);
  }
  for (const c of await lerTudo<{ sale_id: string }>(admin, "deal_committee_coverage", "sale_id")) {
    if (!comites.has(c.sale_id)) comites.set(c.sale_id, []);
  }

  const vendas = await chunkedIn<{ id: string; salesperson_id: string | null }>(
    [...comites.keys()],
    (chunk) =>
      admin.from("sales").select("id, salesperson_id")
        .in("id", chunk)
        .in("status", [...OPEN_SALE_STATUSES_QUERY]),
    { label: "calculate-committee-coverage.vendas" },
  );
  const vendedores = await chunkedIn<{ id: string; auth_user_id: string | null }>(
    [...new Set(vendas.flatMap((v) => v.salesperson_id ?? []))],
    (chunk) => admin.from("salespeople").select("id, auth_user_id").in("id", chunk),
    { label: "calculate-committee-coverage.vendedores" },
  );
  const donos = new Map(vendedores.map((v) => [v.id, v.auth_user_id]));

  const calculatedAt = new Date().toISOString();
  const linhas = vendas.flatMap((venda) => {
    const ownerId = donos.get(venda.salesperson_id ?? "");
    if (!ownerId) return [];
    return [{
      sale_id: venda.id,
      owner_id: ownerId,
      ...avaliarComite(comites.get(venda.id) ?? []),
      calculated_at: calculatedAt,
    }];
  });

  if (linhas.length) {
    const { error } = await admin
      .from("deal_committee_coverage")
      .upsert(linhas, { onConflict: "sale_id" });
    if (error) throw error;
  }

  return { processed: linhas.length, skipped: vendas.length - linhas.length };
}

Deno.serve(withRequestId("calculate-committee-coverage", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return errorEnvelope("BAD_REQUEST", "Method not allowed", {
      status: 405,
      requestId: ctx.requestId,
    });
  }

  try {
    // pg_cron/service_role passam direto; os demais precisam de JWT de usuário.
    const admin = getServiceClient("job interno agendado recalcula a cobertura sem JWT de usuario");
    const interno = await isAuthorizedCronJob(req, admin);
    const caller = interno ? null : await getUserClient(req);

    const { sale_id } = await req.json();
    if (!sale_id) {
      // Lote é exclusivo do job interno: o cron envia só { scheduled_at }.
      if (!interno) {
        return errorEnvelope("BAD_REQUEST", "sale_id required", { requestId: ctx.requestId });
      }
      return new Response(JSON.stringify({ success: true, ...(await recalcularEmLote(admin)) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // A consulta com o JWT do chamador aplica RLS e prova acesso ao negócio
    // antes de qualquer operação com service_role.
    const { data: sale } = await (caller?.client ?? admin)
      .from("sales")
      .select("id, salesperson_id")
      .eq("id", sale_id)
      .single();
    if (!sale) {
      return errorEnvelope("NOT_FOUND", "Sale not found", { requestId: ctx.requestId });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: sp } = await supabase
      .from("salespeople")
      .select("auth_user_id")
      .eq("id", sale.salesperson_id)
      .maybeSingle();
    const ownerId = sp?.auth_user_id;
    if (!ownerId) {
      return errorEnvelope("BAD_REQUEST", "Owner not found", { requestId: ctx.requestId });
    }

    const { data: stakeholders } = await supabase
      .from("deal_stakeholders")
      .select("dmu_role, influence_level, sentiment")
      .eq("sale_id", sale_id)
      .limit(200);

    const avaliacao = avaliarComite(stakeholders || []);

    const { data: coverage, error: upsertErr } = await supabase
      .from("deal_committee_coverage")
      .upsert({
        sale_id,
        owner_id: ownerId,
        ...avaliacao,
        calculated_at: new Date().toISOString(),
      }, { onConflict: "sale_id" })
      .select()
      .single();

    if (upsertErr) throw upsertErr;

    return new Response(JSON.stringify({ success: true, coverage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("calculate-committee-coverage error:", e);
    if (e instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", "unauthorized", { requestId: ctx.requestId });
    }
    return errorEnvelope("INTERNAL_ERROR", "falha ao calcular a cobertura do comite", {
      requestId: ctx.requestId,
    });
  }
}));
