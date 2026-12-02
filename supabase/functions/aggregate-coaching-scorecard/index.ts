import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { toBusinessDate } from "../_shared/business-date.ts";
import { getServiceClient, getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import {
  classificarSaude,
  consolidar,
  forcasEBrechas,
  mediaIgnorandoNulo,
  notaDaSaude,
  notaDoSentimento,
  type Medidas,
} from "./pontuacao.ts";

interface Body { recording_id: string }

const RECS: Record<string, string[]> = {
  talk: [
    "Reduza monólogos: faça pausas a cada 30s para dar espaço ao cliente.",
    "Mire em 40-50% de fala do vendedor; ouça mais nos primeiros 5min.",
    "Diminua interrupções — espere 1s após o cliente terminar.",
  ],
  questions: [
    "Aumente perguntas abertas (como/por que) nos primeiros 5min.",
    "Faça perguntas de descoberta de dor antes de apresentar solução.",
    "Distribua perguntas ao longo da call, não só no início.",
  ],
  objections: [
    "Pratique o framework Acknowledge → Reframe → Resolve com casos reais.",
    "Tenha provas/cases prontos para objeções de preço e timing.",
    "Reduza o tempo de resposta a objeções; reconheça antes de argumentar.",
  ],
  sentiment: [
    "Demonstre mais empatia em momentos negativos do cliente.",
    "Recupere sentimento com perguntas sobre prioridades.",
    "Encerre a call com tom positivo + próximos passos claros.",
  ],
  moments: [
    "Trate sinais de risco (silêncio, frustração) imediatamente.",
    "Confirme entendimento após momentos críticos detectados.",
    "Faça follow-up rápido em momentos com decisão pendente.",
  ],
};

Deno.serve(withRequestId('aggregate-coaching-scorecard', async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Exige JWT válido: sem isso a function rodava como service_role para qualquer chamador com a anon key.
    const caller = await getUserClient(req);

    const { recording_id }: Body = await req.json();
    if (!recording_id) {
      return new Response(JSON.stringify({ error: "recording_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = getServiceClient("recomputa scorecards e agregados de coaching de qualquer vendedor");

    const [recRes, metricsRes, qRes, objRes, sentRes, momRes] = await Promise.all([
      supabase.from("call_recordings").select("id, salesperson_id, sentiment, status").eq("id", recording_id).maybeSingle(),
      supabase.from("call_conversation_metrics").select("engagement_score, pace_score, health").eq("recording_id", recording_id).maybeSingle(),
      supabase.from("call_question_analysis").select("quality_score, health").eq("recording_id", recording_id).maybeSingle(),
      supabase.from("call_objection_analysis").select("handling_score, health").eq("recording_id", recording_id).maybeSingle(),
      supabase.from("call_sentiment_timeline").select("score").eq("recording_id", recording_id).limit(2000),
      supabase.from("call_critical_moments").select("severity").eq("recording_id", recording_id).limit(500),
    ]);

    const rec = recRes.data;
    if (!rec) {
      return new Response(JSON.stringify({ error: "recording not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Só o dono da gravação (ou admin/manager) pode disparar a recomputação do scorecard.
    if (rec.salesperson_id) {
      const { data: owner } = await supabase
        .from("salespeople")
        .select("auth_user_id")
        .eq("id", rec.salesperson_id)
        .maybeSingle();
      if (owner?.auth_user_id !== caller.userId) {
        const { data: isManager, error: roleErr } = await caller.client.rpc(
          "is_admin_or_manager" as never,
          { _user_id: caller.userId } as never,
        );
        if (roleErr) throw roleErr;
        if (!isManager) {
          return new Response(JSON.stringify({ error: "forbidden" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    // Cada dimensão só tem nota se foi medida: `null` significa "sem análise",
    // nunca 0 nem um valor padrão. Ver pontuacao.ts para o motivo.
    const met = metricsRes.data;
    const notasDeMetrica = met
      ? [met.engagement_score, met.pace_score].filter((v): v is number => v !== null && v !== undefined)
      : [];
    const talk_score: number | null = notasDeMetrica.length > 0
      ? Math.round(notasDeMetrica.reduce((s, v) => s + Number(v), 0) / notasDeMetrica.length)
      : notaDaSaude(met?.health);

    const question_score: number | null = qRes.data?.quality_score !== null && qRes.data?.quality_score !== undefined
      ? Number(qRes.data.quality_score)
      : notaDaSaude(qRes.data?.health);

    const objection_score: number | null = objRes.data?.handling_score !== null && objRes.data?.handling_score !== undefined
      ? Number(objRes.data.handling_score)
      : notaDaSaude(objRes.data?.health);

    const sentRows = sentRes.data ?? [];
    const sentiment_score: number | null = sentRows.length > 0
      ? Math.round(((sentRows.reduce((s, r) => s + Number(r.score ?? 0), 0) / sentRows.length) + 1) * 50)
      : notaDoSentimento(rec.sentiment);

    const moments = momRes.data ?? [];
    const critical = moments.filter((m) => m.severity === "critical").length;
    const warnings = moments.filter((m) => m.severity === "warning").length;
    // "Zero momento crítico" só vale como nota 100 quando a análise terminou
    // (`call_recordings.status = 'ready'`). Numa gravação ainda em análise a
    // ausência de linha não é desempenho perfeito.
    const moments_score: number | null = moments.length > 0 || rec.status === "ready"
      ? Math.max(0, 100 - critical * 20 - warnings * 8)
      : null;

    const medidas: Medidas = {
      talk: talk_score,
      questions: question_score,
      objections: objection_score,
      sentiment: sentiment_score,
      moments: moments_score,
    };
    const consolidado = consolidar(medidas);

    if (consolidado.overall === null) {
      // Nenhuma dimensão medida: não há nota a gravar, e inventar uma era
      // exatamente o defeito. A tela mostra "Scorecard não calculado".
      return new Response(JSON.stringify({
        error: "sem_analise_para_pontuar",
        message: "Nenhuma dimensão desta call foi analisada ainda — não há nota a calcular.",
      }), { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const overall_score = consolidado.overall;
    const health = classificarSaude(overall_score);
    const { forcas: top_strengths, brechas: top_gaps } = forcasEBrechas(medidas);

    const recommendations: { category: string; tip: string; priority: number }[] = [];
    top_gaps.forEach((g, idx) => {
      (RECS[g.key] ?? []).slice(0, 2).forEach((tip, i) => {
        recommendations.push({ category: g.key, tip, priority: idx * 10 + i });
      });
    });

    await supabase.from("call_coaching_scorecards").upsert({
      recording_id,
      salesperson_id: rec.salesperson_id,
      overall_score, talk_score, question_score, objection_score, sentiment_score, moments_score,
      health,
      top_strengths, top_gaps, recommendations: recommendations.slice(0, 5),
      factors: {
        critical_moments: critical,
        warning_moments: warnings,
        sentiment_samples: sentRows.length,
        // Quais dimensões entraram na nota, para a tela não apresentar como
        // desempenho do vendedor o que ninguém mediu.
        dimensoes_medidas: consolidado.medidas,
        dimensoes_nao_medidas: consolidado.nao_medidas,
        cobertura_do_peso: consolidado.cobertura_do_peso,
      },
      calculated_at: new Date().toISOString(),
    }, { onConflict: "recording_id" });

    // Aggregate for salesperson (rolling 30d vs prior 30d)
    if (rec.salesperson_id) {
      const now = new Date();
      const start = new Date(now); start.setDate(start.getDate() - 30);
      const prevStart = new Date(now); prevStart.setDate(prevStart.getDate() - 60);

      const { data: scores } = await supabase
        .from("call_coaching_scorecards")
        .select("overall_score, talk_score, question_score, objection_score, sentiment_score, top_gaps, calculated_at")
        .eq("salesperson_id", rec.salesperson_id)
        .gte("calculated_at", prevStart.toISOString())
        .limit(1000);

      const all = scores ?? [];
      const recent = all.filter((s) => new Date(s.calculated_at) >= start);
      const prior = all.filter((s) => new Date(s.calculated_at) < start);

      // Dimensão não medida é `null` e fica FORA da média: o cálculo antigo
      // fazia `Number(null ?? 0)` e puxava a média do vendedor para baixo.
      const media = (arr: typeof all, k: keyof typeof all[number]) =>
        mediaIgnorandoNulo(arr.map((r) => r[k] as number | null));

      const avg_overall = media(recent, "overall_score");
      const prev_overall = media(prior, "overall_score");
      const trend_delta = avg_overall !== null && prev_overall !== null
        ? Math.round((avg_overall - prev_overall) * 10) / 10
        : null;
      const trend_direction = trend_delta === null
        ? "flat"
        : trend_delta > 3 ? "up" : trend_delta < -3 ? "down" : "flat";

      const gapCounts = new Map<string, number>();
      recent.forEach((s) => {
        const gaps = (s.top_gaps as { key: string }[]) ?? [];
        gaps.forEach((g) => gapCounts.set(g.key, (gapCounts.get(g.key) ?? 0) + 1));
      });
      const top_recurring_gap = [...gapCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

      await supabase.from("salesperson_coaching_aggregates").upsert({
        salesperson_id: rec.salesperson_id,
        period_start: toBusinessDate(start),
        period_end: toBusinessDate(now),
        calls_analyzed: recent.length,
        avg_overall,
        avg_talk: media(recent, "talk_score"),
        avg_questions: media(recent, "question_score"),
        avg_objections: media(recent, "objection_score"),
        avg_sentiment: media(recent, "sentiment_score"),
        trend_direction,
        trend_delta,
        top_recurring_gap,
        last_calculated_at: new Date().toISOString(),
      }, { onConflict: "salesperson_id" });
    }

    return new Response(JSON.stringify({
      recording_id,
      overall_score,
      health,
      dimensoes_medidas: consolidado.medidas,
      cobertura_do_peso: consolidado.cobertura_do_peso,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error('aggregate-coaching-scorecard error:', e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
