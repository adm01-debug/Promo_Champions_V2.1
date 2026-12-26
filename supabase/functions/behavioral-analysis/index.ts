import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import {
  EntradaBehavioralAnalysis,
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

interface AnalysisRequest {
  interactionId?: string;
  text: string;
  contactName?: string;
  channel?: string;
  dealId?: string;
}

interface AnalysisResult {
  disc: {
    primary: string;
    secondary: string;
    scores: Record<string, number>;
    description: string;
  };
  emotional_intelligence: {
    score: number;
    empathy: number;
    self_awareness: number;
    social_skills: number;
    notes: string;
  };
  cognitive_biases: Array<{
    bias: string;
    evidence: string;
    severity: 'low' | 'medium' | 'high';
  }>;
  summary: string;
  recommended_approach: string;
}

Deno.serve(
  withRequestId('behavioral-analysis', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    // Autenticação antes do limite: o bucket é chaveado pelo usuário, porque o
    // `x-forwarded-for` é falsificável e compartilhado por NAT.
    let caller;
    try {
      caller = await getUserClient(req);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      console.error('behavioral-analysis authorization failed:', error);
      return new Response(JSON.stringify({ error: 'authorization_unavailable' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rl = enforceRateLimit(req, {
      name: 'behavioral-analysis',
      limit: 20,
      windowSeconds: 60,
      key: caller.userId,
    });
    if (rl) return rl;

    try {
      // Antes: texto curto respondia 200 {error, skipped:true}, e o chamador
      // não distinguia sucesso de recusa. Agora é 422 no envelope único.
      const entrada = await lerEntradaInterna(req, EntradaBehavioralAnalysis, {
        requestId: ctx.requestId,
        corsHeaders,
      });
      if (!entrada.ok) return entrada.resposta;
      const { interactionId, text, contactName, channel, dealId } =
        entrada.dados;

      const LOVABLE_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
      if (!LOVABLE_API_KEY) throw new Error('DEEPSEEK_API_KEY not configured');

      const systemPrompt = `Você é um analista comportamental sênior em vendas B2B. Analise a interação a seguir e retorne JSON estrito com:
- disc: perfil DISC (Dominância, Influência, Estabilidade, Conformidade) — primary, secondary, scores 0-100, description curta
- emotional_intelligence: score geral 0-100, empathy 0-100, self_awareness 0-100, social_skills 0-100, notes
- cognitive_biases: array de vieses cognitivos detectados (ancoragem, confirmação, aversão a perdas, etc) com evidence e severity
- summary: resumo executivo (1-2 frases)
- recommended_approach: abordagem recomendada para o vendedor

Retorne APENAS JSON válido, sem markdown.`;

      const userPrompt = `Contato: ${contactName ?? 'N/A'} | Canal: ${channel ?? 'N/A'}\n\nInteração:\n"""${text}"""`;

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
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            response_format: { type: 'json_object' },
          }),
        }
      );

      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (!aiRes.ok) throw new Error(`AI gateway error: ${aiRes.status}`);

      const aiData = await aiRes.json();
      const content = aiData.choices?.[0]?.message?.content ?? '{}';
      const analysis: AnalysisResult = JSON.parse(content);

      // Persist analysis when an interactionId is provided — automation_runs
      // exige bypass de RLS (insert restrito a service_role).
      if (interactionId) {
        const supabase = getServiceClient('insert de auditoria em automation_runs (RLS)');

        await supabase.from('automation_runs').insert({
          workflow_id: '00000000-0000-0000-0000-000000000000',
          status: 'completed',
          completed_at: new Date().toISOString(),
          trigger_payload: { interactionId, dealId, channel, length: text.length },
          actions_executed: { analysis },
        });
      }

      console.info('Behavioral analysis completed', {
        length: text.length,
        disc: analysis.disc?.primary,
        eq: analysis.emotional_intelligence?.score,
      });

      return new Response(JSON.stringify({ analysis }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      console.error('behavioral-analysis error:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  })
);
