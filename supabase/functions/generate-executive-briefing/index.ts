import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import {
  EntradaGenerateExecutiveBriefing,
  lerEntradaInterna,
} from '../_shared/entrada-interna.ts';
import { fetchWithTimeout } from '../_shared/fetch-with-timeout.ts';
import { enforceRateLimit } from '../_shared/rate-limit.ts';
import {

  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from '../_shared/auth-client.ts';
import { LOVABLE_AI_CHAT_COMPLETIONS_URL, AI_CHAT_DEFAULTS } from '../_shared/ai-gateway.ts';
import { toBusinessDate } from "../_shared/business-date.ts";

interface BriefingPayload {
  headline: string;
  narrative: string;
  key_wins: Array<{ title: string; detail: string }>;
  key_risks: Array<{
    title: string;
    detail: string;
    severity: 'critical' | 'warning' | 'info';
  }>;
  recommended_actions: Array<{ title: string; rationale: string; module?: string }>;
}

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;

const asStr = (v: unknown): string => (typeof v === 'string' ? v : '');

// A LLM pode sair do schema do tool call (jsonb gravado direto quebrava o
// frontend inteiro em .map/.length). Coage cada campo antes de persistir;
// headline/narrative ausentes = resposta inútil, erro limpo em vez de dado
// corrompido na tabela.
function parseBriefingPayload(raw: unknown): BriefingPayload {
  const p = asRecord(raw);
  if (!p) throw new Error('Tool call com payload inválido');
  const headline = asStr(p.headline);
  const narrative = asStr(p.narrative);
  if (!headline && !narrative) {
    throw new Error('Tool call sem headline/narrative');
  }
  const items = (v: unknown): Record<string, unknown>[] =>
    (Array.isArray(v) ? v : [])
      .map(asRecord)
      .filter((i): i is Record<string, unknown> => i !== null);
  return {
    headline,
    narrative,
    key_wins: items(p.key_wins).map(w => ({
      title: asStr(w.title),
      detail: asStr(w.detail),
    })),
    key_risks: items(p.key_risks).map(r => ({
      title: asStr(r.title),
      detail: asStr(r.detail),
      severity:
        r.severity === 'critical' || r.severity === 'warning'
          ? r.severity
          : 'info',
    })),
    recommended_actions: items(p.recommended_actions).map(a => ({
      title: asStr(a.title),
      rationale: asStr(a.rationale),
      ...(typeof a.module === 'string' ? { module: a.module } : {}),
    })),
  };
}

const SYSTEM_PROMPT = `Você é um Chief Revenue Officer experiente. Receberá um snapshot do pipeline de vendas (Pulse Score, KPIs, alertas).
Gere um briefing executivo diário, em português do Brasil, conciso e acionável.

Retorne via tool call \`generate_briefing\` com:
- headline: 1 frase impactante (até 100 chars) resumindo o estado do dia
- narrative: 4-6 parágrafos em markdown explicando o cenário, tendências e prioridades
- key_wins: 2-3 vitórias/pontos fortes
- key_risks: 2-3 riscos críticos com severidade
- recommended_actions: exatamente 3 ações concretas para o dia
Tom: estratégico, direto, sem jargão vazio.`;

Deno.serve(
  withRequestId('generate-executive-briefing', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    // Rate limit por IP — endpoint de IA consome créditos (função não autentica chamador)
    const rl = enforceRateLimit(req, {
      name: 'generate-executive-briefing',
      limit: 10,
      windowSeconds: 60,
    });
    if (rl) return rl;

    try {
      // Exige JWT válido: sem isso a function rodava como service_role para qualquer chamador com a anon key.
      const caller = await getUserClient(req);

      // Briefing executivo é material de gestão: restrito a admin/manager.
      const { data: isManager, error: roleErr } = await caller.client.rpc(
        'is_admin_or_manager' as never,
        { _user_id: caller.userId } as never
      );
      if (roleErr) throw roleErr;
      if (!isManager) {
        return new Response(JSON.stringify({ error: 'forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
      const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const LOVABLE_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
      if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY não configurada');

      const authHeader = caller.authHeader;
      const supabase = getServiceClient(
        'escreve executive_briefings e lê histórico cross-user'
      );

      const entrada = await lerEntradaInterna(
        req,
        EntradaGenerateExecutiveBriefing,
        { requestId: ctx.requestId, corsHeaders }
      );
      if (!entrada.ok) return entrada.resposta;
      const body = entrada.dados;
      const generated_by: 'auto' | 'manual' = body.auto ? 'auto' : 'manual';
      const today = toBusinessDate();

      // Idempotência por dia
      const { data: existing } = await supabase
        .from('executive_briefings')
        .select('*')
        .eq('briefing_date', today)
        .maybeSingle();
      if (existing && !body?.force) {
        return new Response(JSON.stringify(existing), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Snapshot do Pulse
      const pulseRes = await fetchWithTimeout(
        `${SUPABASE_URL}/functions/v1/pipeline-pulse-aggregator`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader || `Bearer ${SERVICE_KEY}`,
            apikey: SERVICE_KEY,
          },
          body: JSON.stringify({}),
        }
      );
      const pulse = pulseRes.ok
        ? await pulseRes.json()
        : { pulse_score: 0, kpis: [], alerts: [], trends: {} };

      // Histórico 7d
      const { data: history } = await supabase
        .from('executive_briefings')
        .select('briefing_date, pulse_score, headline')
        .order('briefing_date', { ascending: false })
        .limit(7);

      // Lovable AI com tool calling
      const aiRes = await fetchWithTimeout(
        LOVABLE_AI_CHAT_COMPLETIONS_URL,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...AI_CHAT_DEFAULTS,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              {
                role: 'user',
                content: `SNAPSHOT DE HOJE (${today}):\n${JSON.stringify(pulse, null, 2)}\n\nHISTÓRICO RECENTE:\n${JSON.stringify(history ?? [], null, 2)}`,
              },
            ],
            tools: [
              {
                type: 'function',
                function: {
                  name: 'generate_briefing',
                  description: 'Gera o briefing executivo diário',
                  parameters: {
                    type: 'object',
                    properties: {
                      headline: { type: 'string' },
                      narrative: { type: 'string' },
                      key_wins: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            detail: { type: 'string' },
                          },
                          required: ['title', 'detail'],
                        },
                      },
                      key_risks: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            detail: { type: 'string' },
                            severity: {
                              type: 'string',
                              enum: ['critical', 'warning', 'info'],
                            },
                          },
                          required: ['title', 'detail', 'severity'],
                        },
                      },
                      recommended_actions: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            rationale: { type: 'string' },
                            module: { type: 'string' },
                          },
                          required: ['title', 'rationale'],
                        },
                      },
                    },
                    required: [
                      'headline',
                      'narrative',
                      'key_wins',
                      'key_risks',
                      'recommended_actions',
                    ],
                  },
                },
              },
            ],
            tool_choice: { type: 'function', function: { name: 'generate_briefing' } },
          }),
        }
      );

      if (!aiRes.ok) {
        const t = await aiRes.text();
        console.error('AI error', aiRes.status, t);
        if (aiRes.status === 429) {
          return new Response(
            JSON.stringify({
              error: 'Limite de requisições excedido. Tente novamente em instantes.',
            }),
            {
              status: 429,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        if (aiRes.status === 402) {
          return new Response(
            JSON.stringify({
              error: 'Créditos de IA esgotados. Adicione créditos no workspace.',
            }),
            {
              status: 402,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        throw new Error('Falha na IA');
      }

      const aiJson = await aiRes.json();
      const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
      if (!toolCall?.function?.arguments) throw new Error('Resposta sem tool call');
      const payload = parseBriefingPayload(
        JSON.parse(toolCall.function.arguments)
      );

      const row = {
        briefing_date: today,
        pulse_score: Math.round(pulse.pulse_score ?? 0),
        headline: payload.headline.slice(0, 200),
        narrative: payload.narrative,
        key_wins: payload.key_wins ?? [],
        key_risks: payload.key_risks ?? [],
        recommended_actions: (payload.recommended_actions ?? []).slice(0, 3),
        generated_by,
      };

      const { data: upserted, error: upErr } = await supabase
        .from('executive_briefings')
        .upsert(row, { onConflict: 'briefing_date' })
        .select()
        .single();
      if (upErr) throw upErr;

      return new Response(JSON.stringify(upserted), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      console.error('generate-executive-briefing error', e);
      return new Response(
        JSON.stringify({ error: e instanceof Error ? e.message : 'Erro desconhecido' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  })
);
