import { getCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { withRequestId } from "../_shared/request-id.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { getStageProbabilities } from "../_shared/stage-probabilities.ts";
import { toBusinessMonthStart } from "../_shared/business-date.ts";
import { isLostSaleStatus, isOpenSaleStatus, isWonSaleStatus } from "../_shared/sale-statuses.ts";

Deno.serve(withRequestId("revops-hub", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Autorização: exige usuário autenticado com papel admin/manager (dashboard agrega pipeline/comissões de toda a equipe).
    try {
      const caller = await getUserClient(req);
      const { data: allowed, error: roleError } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never
      );
      if (roleError) throw roleError;
      if (!allowed) {
        return new Response(JSON.stringify({ error: "forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: "unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("revops-hub authorization failed:", error);
      return new Response(JSON.stringify({ error: "authorization_unavailable" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const horizonDays = Number(url.searchParams.get("horizon") ?? "90");
    const since = new Date(Date.now() - horizonDays * 86400000).toISOString();

    const [salesRes, activitiesRes, commissionsRes, goalsRes] = await Promise.all([
      supabase.from("sales").select("id,amount,stage,status,created_at,updated_at,salesperson_id").eq("eh_teste", false).limit(10000),
      supabase.from("activities").select("id,outcome,created_at").is("deleted_at", null).gte("created_at", since).limit(50000),
      supabase.from("commissions").select("commission_amount,status,created_at").eq("eh_teste", false).gte("created_at", since).limit(10000),
      supabase
        .from("sales_goals")
        .select("salesperson_id, goal_amount, month, salespeople!inner(eh_teste)")
        .eq("salespeople.eh_teste", false)
        .lte("month", toBusinessMonthStart())
        .order("month", { ascending: false })
        .limit(5000),
    ]);

    const sales = salesRes.data ?? [];
    const activities = activitiesRes.data ?? [];
    const commissions = commissionsRes.data ?? [];
    if (goalsRes.error) throw goalsRes.error;
    const salesGoals = goalsRes.data ?? [];

    // Pipeline ativo — conjuntos canônicos: ganhas = completed/won/closed
    // (won/closed inflavam o pipeline), perdidas = lost/cancelled.
    const openDeals = sales.filter((s) => isOpenSaleStatus(s.status));
    const wonDeals = sales.filter((s) => isWonSaleStatus(s.status) && s.created_at >= since);
    const lostDeals = sales.filter((s) => isLostSaleStatus(s.status) && s.created_at >= since);

    // Pipeline coverage e weighted forecast — pesos vêm de public.stage_probabilities
    const stageProbs = await getStageProbabilities(supabase);
    const totalPipeline = openDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const weightedForecast = openDeals.reduce(
      (sum, d) => sum + Number(d.amount || 0) * (stageProbs[d.stage] ?? 0.1),
      0,
    );
    const closedRevenue = wonDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);

    // Win rate
    const totalClosed = wonDeals.length + lostDeals.length;
    const winRate = totalClosed > 0 ? (wonDeals.length / totalClosed) * 100 : 0;

    // Sales velocity (deals * avg_value * win_rate / cycle_days)
    const cycleDays = wonDeals.length
      ? wonDeals.reduce((sum, d) => {
          const days =
            (new Date(d.updated_at).getTime() - new Date(d.created_at).getTime()) / 86400000;
          return sum + days;
        }, 0) / wonDeals.length
      : 0;
    const avgDealSize = wonDeals.length ? closedRevenue / wonDeals.length : 0;
    const velocity =
      cycleDays > 0 ? (openDeals.length * avgDealSize * (winRate / 100)) / cycleDays : 0;

    // Stage distribution
    const stageDistribution: Record<string, { count: number; value: number }> = {};
    openDeals.forEach((d) => {
      if (!stageDistribution[d.stage]) stageDistribution[d.stage] = { count: 0, value: 0 };
      stageDistribution[d.stage].count++;
      stageDistribution[d.stage].value += Number(d.amount || 0);
    });

    // Activity efficiency
    // Os tres rotulos que estavam aqui — "successful", "interested" e
    // "meeting_scheduled" — NAO EXISTEM no enum public.activity_outcome, cujos
    // valores sao: connected, no_answer, scheduled, voicemail, busy, callback,
    // not_interested, qualified, bad_timing, wrong_person, unsubscribed. O
    // filtro nunca casava, entao activity_efficiency era 0 por construcao — e
    // esse numero chega na tela como KPI "Eficiencia Atividades"
    // (src/components/revops/RevOpsHub.tsx:191-195).
    //
    // Por que o typecheck nunca pegou: supabase/functions/ esta FORA do projeto
    // tsc (tsconfig.app.json tem include: ["src"]) e o client desta function e
    // destipado, entao `a.outcome` e string solta aqui. Nao ha type checking
    // nenhum sobre este literal — nao foi o tipo de src/types/index.ts que
    // falhou, ele nem alcanca este arquivo.
    //
    // ['connected','scheduled','qualified'] nao e regra nova: e a definicao de
    // "atividade produtiva" que o sistema ja repete em
    // src/components/activities/ActivityHeatmap.tsx:48,
    // src/hooks/bi/useBISDRTransformers.ts:103 e :116 e
    // src/components/dashboard/widgets/ActivitiesTodayWidget.tsx:36-38.
    // 'callback' fica de fora de proposito: recontato prometido nao e avanco.
    const positiveOutcomes = activities.filter((a) =>
      ["connected", "scheduled", "qualified"].includes(a.outcome),
    ).length;
    const activityEfficiency =
      activities.length > 0 ? (positiveOutcomes / activities.length) * 100 : 0;

    // Commission earned
    const earnedCommissions = commissions
      .filter((c) => c.status === "paid")
      .reduce((sum, c) => sum + Number(c.commission_amount || 0), 0);
    const pendingCommissions = commissions
      .filter((c) => c.status === "pending")
      .reduce((sum, c) => sum + Number(c.commission_amount || 0), 0);

    // Health: pipeline coverage ratio (3x cota geralmente saudável).
    // Meta mensal por vendedor = goal_amount mais recente de sales_goals
    // (mês ≤ corrente — cobre vendedor sem meta lançada no mês corrente).
    // Escalada pelo horizonte (meta mensal × horizon/30).
    // Sem meta configurada → target 0 e ratio 0 (sem constante inventada).
    const latestGoalBySp = new Map<string, number>();
    for (const g of salesGoals) {
      if (!latestGoalBySp.has(g.salesperson_id)) {
        latestGoalBySp.set(g.salesperson_id, Number(g.goal_amount ?? 0));
      }
    }
    const monthlyBase = Array.from(latestGoalBySp.values()).reduce((sum, v) => sum + v, 0);
    const goalSource = monthlyBase > 0 ? "sales_goals" : "none";
    const monthlyTarget = monthlyBase * (horizonDays / 30);
    const coverageRatio = monthlyTarget > 0 ? totalPipeline / monthlyTarget : 0;

    let healthLabel = "critical";
    if (coverageRatio >= 3) healthLabel = "excellent";
    else if (coverageRatio >= 2) healthLabel = "healthy";
    else if (coverageRatio >= 1) healthLabel = "warning";

    return new Response(
      JSON.stringify({
        horizon_days: horizonDays,
        kpis: {
          total_pipeline: totalPipeline,
          weighted_forecast: weightedForecast,
          closed_revenue: closedRevenue,
          win_rate: Math.round(winRate * 10) / 10,
          avg_deal_size: Math.round(avgDealSize),
          cycle_days: Math.round(cycleDays),
          velocity: Math.round(velocity),
          coverage_ratio: Math.round(coverageRatio * 100) / 100,
          activity_efficiency: Math.round(activityEfficiency * 10) / 10,
          earned_commissions: earnedCommissions,
          pending_commissions: pendingCommissions,
        },
        health: {
          label: healthLabel,
          coverage_ratio: coverageRatio,
          monthly_target: monthlyTarget,
          goal_source: goalSource,
          recommendation:
            healthLabel === "critical"
              ? "Pipeline insuficiente. Acelere prospecção urgentemente."
              : healthLabel === "warning"
                ? "Cobertura abaixo do ideal. Reforce geração de leads."
                : healthLabel === "healthy"
                  ? "Pipeline saudável. Mantenha o ritmo."
                  : "Pipeline excelente. Foco em conversão e qualidade.",
        },
        stage_distribution: stageDistribution,
        deal_counts: {
          open: openDeals.length,
          won: wonDeals.length,
          lost: lostDeals.length,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error('revops-hub error:', e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
