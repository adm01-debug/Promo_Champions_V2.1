import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

import { enforceRateLimit, rateLimitUserKey } from '../_shared/rate-limit.ts';
import { substituiSeTiverConteudo } from "./substituir.ts";
import { criticosNovos, LIMIAR_CRITICO } from "./alertas.ts";

import { aggregateDeDimensoes, rotuloUtil } from "./dimensoes.ts";
import type { AnaliseComOrigem } from "./dimensoes.ts";
import type { Analysis } from "./analise.ts";
import { AI_CHAT_DEFAULTS, LOVABLE_AI_CHAT_COMPLETIONS_URL } from "../_shared/ai-gateway.ts";

const LOVABLE_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');


function aggregate(rows: Analysis[]) {
  const winFactors = new Map<
    string,
    { count: number; cycle: number[]; amt: number[] }
  >();
  const lossFactors = new Map<
    string,
    { count: number; cycle: number[]; amt: number[] }
  >();
  const stuckStages = new Map<
    string,
    { count: number; cycle: number[]; amt: number[] }
  >();
  const competitors = new Map<
    string,
    { encounters: number; wins: number; cycle: number[]; amt: number[] }
  >();
  const segments = new Map<string, { wins: number; losses: number }>();

  for (const r of rows) {
    const key = rotuloUtil(r.primary_reason) ?? "Não informado";
    const cycle = r.cycle_days ?? 0;
    const amt = r.amount ?? 0;
    const target = r.outcome === "won" ? winFactors : lossFactors;
    const e = target.get(key) ?? { count: 0, cycle: [], amt: [] };
    e.count++;
    e.cycle.push(cycle);
    e.amt.push(amt);
    target.set(key, e);

    if (r.outcome === "lost" && r.lost_stage) {
      const s = stuckStages.get(r.lost_stage) ??
        { count: 0, cycle: [], amt: [] };
      s.count++;
      s.cycle.push(cycle);
      s.amt.push(amt);
      stuckStages.set(r.lost_stage, s);
    }
    if (r.competitor) {
      const c = competitors.get(r.competitor) ?? {
        encounters: 0,
        wins: 0,
        cycle: [],
        amt: [],
      };
      c.encounters++;
      if (r.outcome === "won") c.wins++;
      c.cycle.push(cycle);
      c.amt.push(amt);
      competitors.set(r.competitor, c);
    }
    if (r.segment) {
      const sg = segments.get(r.segment) ?? { wins: 0, losses: 0 };
      if (r.outcome === "won") sg.wins++;
      else sg.losses++;
      segments.set(r.segment, sg);
    }
  }

  const avg = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const total = rows.length || 1;

  const patterns: Array<Record<string, unknown>> = [];
  for (const [label, v] of winFactors) {
    patterns.push({
      pattern_type: "win_factor",
      label,
      outcome: "won",
      frequency: v.count,
      win_rate: 100,
      avg_cycle_days: avg(v.cycle),
      avg_amount: avg(v.amt),
      confidence: Math.min(100, (v.count / total) * 100 * 2),
    });
  }
  for (const [label, v] of lossFactors) {
    patterns.push({
      pattern_type: "loss_factor",
      label,
      outcome: "lost",
      frequency: v.count,
      win_rate: 0,
      avg_cycle_days: avg(v.cycle),
      avg_amount: avg(v.amt),
      confidence: Math.min(100, (v.count / total) * 100 * 2),
    });
  }
  for (const [label, v] of stuckStages) {
    patterns.push({
      pattern_type: "stuck_stage",
      label,
      outcome: "lost",
      frequency: v.count,
      win_rate: 0,
      avg_cycle_days: avg(v.cycle),
      avg_amount: avg(v.amt),
      confidence: Math.min(100, (v.count / total) * 100 * 2),
    });
  }
  for (const [label, v] of competitors) {
    patterns.push({
      pattern_type: "competitor",
      label,
      outcome: null,
      frequency: v.encounters,
      win_rate: v.encounters ? (v.wins / v.encounters) * 100 : 0,
      avg_cycle_days: avg(v.cycle),
      avg_amount: avg(v.amt),
      confidence: Math.min(100, (v.encounters / total) * 100 * 2),
    });
  }
  for (const [label, v] of segments) {
    const tot = v.wins + v.losses;
    patterns.push({
      pattern_type: "icp_match",
      label,
      outcome: null,
      frequency: tot,
      win_rate: tot ? (v.wins / tot) * 100 : 0,
      avg_cycle_days: 0,
      avg_amount: 0,
      confidence: Math.min(100, (tot / total) * 100 * 2),
    });
  }
  return patterns;
}

/** Por que a geração de insights não produziu nada — a resposta precisa dizer. */
type MotivoInsights = "gerados" | "sem_chave_de_ia" | "sem_padroes" | "falha_na_ia";

interface ResultadoInsights {
  insights: Array<Record<string, unknown>>;
  motivo: MotivoInsights;
}

async function generateInsights(
  patterns: Array<Record<string, unknown>>,
  totalRows: number,
): Promise<ResultadoInsights> {
  if (!LOVABLE_API_KEY) return { insights: [], motivo: "sem_chave_de_ia" };
  if (patterns.length === 0) return { insights: [], motivo: "sem_padroes" };
  try {
    const top = patterns
      .slice()
      .sort((a, b) => (b.frequency as number) - (a.frequency as number))
      .slice(0, 20);
    const resp = await fetchWithTimeout(
      LOVABLE_AI_CHAT_COMPLETIONS_URL,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...AI_CHAT_DEFAULTS,
          messages: [
            {
              role: "system",
              content:
                "Você é um analista de vendas B2B. Gere 3-5 insights acionáveis em PT-BR a partir de padrões de win/loss. Use tool call.",
            },
            {
              role: "user",
              content: `Total deals analisados: ${totalRows}\nPadrões:\n${
                JSON.stringify(top)
              }`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "emit_insights",
                description: "Emite insights acionáveis",
                parameters: {
                  type: "object",
                  properties: {
                    insights: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          insight_type: {
                            type: "string",
                            enum: [
                              "win_pattern",
                              "loss_pattern",
                              "competitor",
                              "icp",
                              "process",
                            ],
                          },
                          title: { type: "string" },
                          description: {
                            type: "string",
                            description: "Recomendação acionável em 1-2 frases",
                          },
                          severity: {
                            type: "string",
                            enum: ["info", "opportunity", "risk"],
                          },
                        },
                        required: [
                          "insight_type",
                          "title",
                          "description",
                          "severity",
                        ],
                      },
                    },
                  },
                  required: ["insights"],
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "emit_insights" },
          },
        }),
      },
    );
    if (!resp.ok) throw new Error(`AI ${resp.status}`);
    const data = await resp.json();
    const args = JSON.parse(
      data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments ?? "{}",
    );
    const gerados = Array.isArray(args.insights)
      ? args.insights.slice(0, 5).map((i: Record<string, unknown>) => ({
        ...i,
        evidence: { sample_size: totalRows, top_patterns: top.slice(0, 5) },
      }))
      : [];
    // Resposta da IA sem nenhum insight não é "gerado": é falha de conteúdo, e
    // tratar como sucesso apagaria a tabela (ver substituiSeTiverConteudo).
    return gerados.length > 0
      ? { insights: gerados, motivo: "gerados" as const }
      : { insights: [], motivo: "falha_na_ia" as const };
  } catch (e) {
    console.error("AI insights error", e);
    return { insights: [], motivo: "falha_na_ia" };
  }
}


/**
 * Quem pode chamar: admin/manager (JWT de usuário) ou o cron
 * mine-win-loss-patterns-daily (service_role/anon + X-Cron-Secret).
 * Exportado para teste sem subir Deno.serve (D028).
 */
/** Client service_role: só o encadeamento de leitura usado na checagem do cron. */
export interface AdminSecretReader {
  from(t: string): {
    select(cols: string): {
      eq(col: string, val: string): {
        maybeSingle(): PromiseLike<{
          data: { value: string } | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
}
export async function decideCaller(
  req: Request,
  admin: AdminSecretReader,
): Promise<{ caller: Awaited<ReturnType<typeof getUserClient>> | null; erro?: "unauthorized" }> {
  try {
    return { caller: await getUserClient(req) };
  } catch (e) {
    if (!(e instanceof UnauthorizedError)) throw e;
    const autorizadoCron = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await admin
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value;
    });
    if (!autorizadoCron) return { caller: null, erro: "unauthorized" };
    return { caller: null };
  }
}

Deno.serve(
  withRequestId("mine-win-loss-patterns", async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }
    // Rate limit por usuário autenticado (fallback: IP) — endpoint de IA consome créditos
    const rl = enforceRateLimit(req, {
      name: 'mine-win-loss-patterns',
      limit: 20,
      windowSeconds: 60,
      key: rateLimitUserKey(req),
    });
    if (rl) return rl;
    try {
      // Apaga e regenera win_loss_patterns/win_loss_insights de toda a
      // organização (operação destrutiva): admin/manager quando vem de
      // usuário; o cron mine-win-loss-patterns-daily entra pelo segredo
      // compartilhado (allowlist de trigger_internal_edge_job).
      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );

      // O SupabaseClient genérico estoura a profundidade de instanciação do TS
      // ao casar com AdminSecretReader; o encadeamento usado é o mesmo.
      const { caller, erro } = await decideCaller(req, admin as unknown as AdminSecretReader);
      if (erro === "unauthorized") throw new UnauthorizedError("invalid_or_expired_token");

      if (caller) {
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

      const { data: rows, error } = await admin
        .from("win_loss_analyses")
        .select(
          "outcome,primary_reason,competitor,lost_stage,cycle_days,amount,segment," +
            "sales:sale_id(category,source)",
        )
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;

      type VendaOrigem = { category: string | null; source: string | null };
      const brutas = (rows ?? []) as unknown as Array<
        Analysis & { sales: VendaOrigem | VendaOrigem[] | null }
      >;
      const analyses: AnaliseComOrigem[] = brutas.map((r) => {
        const s = Array.isArray(r.sales) ? r.sales[0] : r.sales;
        return { ...r, category: s?.category ?? null, source: s?.source ?? null };
      });

      // Motivo classificado só entra se for rótulo útil; `icp_match` sai do
      // cálculo antigo porque agora vem de categoria real (aggregateDeDimensoes).
      const patterns = [
        ...aggregate(analyses).filter((p) => p.pattern_type !== "icp_match"),
        ...aggregateDeDimensoes(analyses),
      ].map((p) => ({ ...p, computed_at: new Date().toISOString() }));

      // `substituiSeTiverConteudo` (./substituir.ts) só apaga quando há linha
      // nova para pôr no lugar, e propaga erro de escrita em vez de engolir.
      const ioDe = (tabela: "win_loss_patterns" | "win_loss_insights") => ({
        apagarTudo: async () => {
          const { error } = await admin
            .from(tabela)
            .delete()
            .neq("id", "00000000-0000-0000-0000-000000000000");
          return { error };
        },
        inserir: async (linhas: readonly Record<string, unknown>[]) => {
          const { error } = await admin
            .from(tabela)
            .insert(linhas as Record<string, unknown>[]);
          return { error };
        },
      });

      // Lido antes da troca: é o que diz se um padrão crítico é novidade.
      const { data: anteriores, error: erroAnteriores } = await admin
        .from("win_loss_patterns")
        .select("pattern_type,label,confidence")
        .gt("confidence", LIMIAR_CRITICO);

      const statusPatterns = await substituiSeTiverConteudo(
        patterns,
        ioDe("win_loss_patterns"),
      );

      // Sem a lista anterior não dá para saber o que é novo: não alerta.
      if (statusPatterns === "substituido" && !erroAnteriores) {
        for (const padrao of criticosNovos(anteriores ?? [], patterns)) {
          const { error } = await admin.functions.invoke("notify-critical-pattern", {
            body: { name: padrao.label, confidence: padrao.confidence },
          });
          // Falha no e-mail não derruba a mineração já gravada.
          if (error) ctx.log("warn", "alerta_padrao_critico_falhou", { error: error.message });
        }
      }

      const { insights, motivo } = await generateInsights(patterns, analyses.length);
      const statusInsights = await substituiSeTiverConteudo(
        insights,
        ioDe("win_loss_insights"),
      );

      return new Response(
        JSON.stringify({
          ok: true,
          patterns: patterns.length,
          insights: insights.length,
          analyzed: analyses.length,
          // Dizer o que aconteceu de verdade: antes, "0 insights" com ok:true
          // era indistinguível de "a IA está fora do ar e eu apaguei tudo".
          insights_motivo: motivo,
          patterns_status: statusPatterns,
          insights_status: statusInsights,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        return errorEnvelope("UNAUTHORIZED", "unauthorized", {
          requestId: ctx.requestId,
        });
      }
      ctx.log("error", "mineracao_falhou", {
        error: e instanceof Error ? e.message : String(e),
      });
      return errorEnvelope("INTERNAL_ERROR", "falha ao minerar padroes", {
        requestId: ctx.requestId,
      });
    }
  }),
);
