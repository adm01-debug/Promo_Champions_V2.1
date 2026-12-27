import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  EntradaAutoEnrollCadence,
  lerEntradaInterna,
} from "../_shared/entrada-interna.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { toBusinessDate } from "../_shared/business-date.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { usaClientDoUsuario } from "../_shared/auth-client-canary.ts";
import { OPEN_SALE_STATUSES_QUERY } from "../_shared/sale-statuses.ts";

// Nome da funcao, como o diretorio: a flag do canario SEC-08 deriva dele.
const FUNCTION_NAME = "auto-enroll-cadence";



interface EnrollResult {
  sale_id: string;
  enrolled: boolean;
  rule_id?: string;
  cadence_id?: string;
  rule_name?: string;
  reason?: string;
}

Deno.serve(withRequestId('auto-enroll-cadence', async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Inscrição em cadências escreve prospect_cadences/cadence_tasks de
    // qualquer vendedor — exige JWT de usuário com papel admin/manager.
    let caller;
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
    const { data: isPrivileged, error: roleError } = await caller.client.rpc(
      "is_admin_or_manager" as never,
      { _user_id: caller.userId } as never,
    );
    if (roleError) throw roleError;
    if (!isPrivileged) {
      return new Response(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Bypass de RLS necessário: inscreve sales de todos os vendedores.
    //
    // SEC-08 canario: com USE_USER_CLIENT_AUTO_ENROLL_CADENCE ligada, o bypass
    // vira client do usuario (RLS vale) sem deploy - ver auth-client-canary.ts.
    const supabase = usaClientDoUsuario(FUNCTION_NAME, Deno.env.toObject())
      ? caller.client
      : getServiceClient(
          "inscricao em massa em cadencias cobre sales de toda a equipe",
        );

    const entrada = await lerEntradaInterna(req, EntradaAutoEnrollCadence, {
      requestId: ctx.requestId,
      corsHeaders,
    });
    if (!entrada.ok) return entrada.resposta;
    const body = entrada.dados;

    // Modo batch: pega todas sales sem cadência ativa nas últimas 24h
    let saleIds = body.sale_ids ?? [];
    if (saleIds.length === 0) {
      const { data: recentSales } = await supabase
        .from("sales")
        .select("id")
        .eq("eh_teste", false)
        // Faltavam "won" e "closed": negocio ganho pelo sync Bitrix24
        // continuava elegivel a cadencia de prospeccao.
        .in("status", [...OPEN_SALE_STATUSES_QUERY])
        .gte("updated_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .limit(200);
      saleIds = (recentSales ?? []).map((s) => s.id);
    }

    // Phase 1: run all rule-match RPCs in parallel (was sequential per saleId)
    const ruleMatchResults = await Promise.all(
      saleIds.map((saleId) =>
        supabase
          .rpc("find_matching_cadence_rule", { _sale_id: saleId })
          .then((r) => ({ saleId, data: r.data, error: r.error }))
      ),
    );

    const matched: Array<{ saleId: string; rule_id: string; cadence_id: string; rule_name: string }> = [];
    const noMatchIds: string[] = [];
    // Falha na consulta da regra NÃO é "nenhuma regra casou": antes as duas
    // situações caíam no mesmo balde e saíam como `reason: "no_match"`, o que
    // esconde erro de banco atrás de um resultado de negócio.
    const lookupFailures: Array<{ saleId: string; motivo: string }> = [];
    for (const r of ruleMatchResults) {
      if (r.error) {
        lookupFailures.push({ saleId: r.saleId, motivo: r.error.message });
      } else if (!r.data || r.data.length === 0) {
        noMatchIds.push(r.saleId);
      } else {
        matched.push({ saleId: r.saleId, ...r.data[0] });
      }
    }

    // Por que nenhuma venda foi inscrita? Sem isto, "nenhuma regra casou" e
    // "não existe regra cadastrada" eram indistinguíveis — e hoje, em
    // produção, cadence_enrollment_rules está vazia, então o auto-enroll
    // nunca inscreve ninguém e isso não aparecia em lugar nenhum.
    let regrasAtivas: number | null = null;
    if (noMatchIds.length > 0 || lookupFailures.length > 0) {
      const { count } = await supabase
        .from("cadence_enrollment_rules")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);
      regrasAtivas = count ?? 0;
      ctx.log(
        regrasAtivas === 0 || lookupFailures.length > 0 ? "warn" : "info",
        "auto_enroll_sem_inscricao",
        {
          vendas_avaliadas: saleIds.length,
          sem_regra_compativel: noMatchIds.length,
          falha_na_consulta: lookupFailures.length,
          regras_ativas_cadastradas: regrasAtivas,
          primeiro_erro: lookupFailures[0]?.motivo ?? null,
        },
      );
    }

    // Phase 2: batch-fetch salesperson_ids for all matched sales (was N queries)
    const matchedSaleIds = matched.map((m) => m.saleId);
    const salespersonBySaleId = new Map<string, string | null>();
    if (matchedSaleIds.length > 0) {
      const salesData = await chunkedIn<{ id: string; salesperson_id: string | null }>(
        matchedSaleIds,
        (chunk) => supabase.from("sales").select("id, salesperson_id").in("id", chunk),
        { parallel: true, label: "auto-enroll-cadence.sales" },
      );
      for (const s of salesData) salespersonBySaleId.set(s.id, s.salesperson_id);
    }

    // Phase 3: batch-fetch steps for all unique cadence_ids (was N queries)
    const uniqueCadenceIds = [...new Set(matched.map((m) => m.cadence_id))];
    const stepsByCadenceId = new Map<string, Array<{ id: string; day_number: number }>>();
    if (uniqueCadenceIds.length > 0) {
      const allSteps = await chunkedIn<{ id: string; day_number: number; cadence_id: string }>(
        uniqueCadenceIds,
        (chunk) => supabase
          .from("cadence_steps")
          .select("id, day_number, cadence_id")
          // Passo arquivado nao entra em inscricao nova (20270153000000).
          .is("arquivado_em", null)
          .in("cadence_id", chunk)
          .order("day_number", { ascending: true }),
        { parallel: true, label: "auto-enroll-cadence.steps" },
      );
      for (const step of allSteps) {
        const bucket = stepsByCadenceId.get(step.cadence_id) ?? [];
        bucket.push({ id: step.id, day_number: step.day_number });
        stepsByCadenceId.set(step.cadence_id, bucket);
      }
    }

    // Phase 4: insert enrollments in parallel — each row needs its own id back
    const today = new Date();
    const enrollmentInserts = await Promise.all(
      matched.map((m) => {
        const steps = stepsByCadenceId.get(m.cadence_id) ?? [];
        const firstDay = steps[0]?.day_number ?? 1;
        const firstDate = new Date(today);
        firstDate.setDate(firstDate.getDate() + firstDay - 1);
        return supabase
          .from("prospect_cadences")
          .insert({
            sale_id: m.saleId,
            cadence_id: m.cadence_id,
            salesperson_id: salespersonBySaleId.get(m.saleId) ?? null,
            enrolled_via_rule_id: m.rule_id,
            enrollment_source: "auto",
            next_action_date: toBusinessDate(firstDate),
          })
          .select("id, sale_id, cadence_id")
          .single()
          .then((r) => ({ m, data: r.data, error: r.error }));
      }),
    );

    // Phase 5: batch insert ALL cadence tasks in one call (was N inserts)
    const allTasks: Array<{ prospect_cadence_id: string; cadence_step_id: string; scheduled_date: string }> = [];
    for (const ins of enrollmentInserts) {
      if (!ins.data) continue;
      const steps = stepsByCadenceId.get(ins.data.cadence_id) ?? [];
      for (const step of steps) {
        const d = new Date(today);
        d.setDate(d.getDate() + step.day_number - 1);
        allTasks.push({
          prospect_cadence_id: ins.data.id,
          cadence_step_id: step.id,
          scheduled_date: toBusinessDate(d),
        });
      }
    }
    if (allTasks.length > 0) {
      await supabase.from("cadence_tasks").insert(allTasks);
    }

    // Build consolidated results
    const results: EnrollResult[] = [
      ...noMatchIds.map((saleId) => ({ sale_id: saleId, enrolled: false, reason: "no_match" })),
      ...lookupFailures.map((f) => ({
        sale_id: f.saleId,
        enrolled: false,
        reason: `rule_lookup_failed: ${f.motivo}`,
      })),
      ...enrollmentInserts.map((ins) => {
        if (ins.error || !ins.data) {
          return { sale_id: ins.m.saleId, enrolled: false, reason: ins.error?.message ?? "insert_failed" };
        }
        return { sale_id: ins.m.saleId, enrolled: true, rule_id: ins.m.rule_id, cadence_id: ins.m.cadence_id, rule_name: ins.m.rule_name };
      }),
    ];

    const enrolledCount = results.filter((r) => r.enrolled).length;

    return new Response(
      JSON.stringify({
        processed: results.length,
        enrolled: enrolledCount,
        // Quem chama passa a ver o motivo real de zero inscrição.
        active_rules: regrasAtivas,
        lookup_failures: lookupFailures.length,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  } catch (e) {
    console.error('auto-enroll-cadence error:', e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 },
    );
  }
}));
