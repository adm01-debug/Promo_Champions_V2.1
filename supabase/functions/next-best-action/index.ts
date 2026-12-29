import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import {
  validateUUID,
  collectErrors,
  validationErrorResponse,
} from '../_shared/validation.ts';
import { fetchWithTimeout } from '../_shared/fetch-with-timeout.ts';
import { enforceRateLimit } from '../_shared/rate-limit.ts';
import {

  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from '../_shared/auth-client.ts';
import { LOVABLE_AI_CHAT_COMPLETIONS_URL, AI_CHAT_DEFAULTS } from '../_shared/ai-gateway.ts';
import { OPEN_SALE_STATUSES, WON_SALE_STATUSES } from '../_shared/sale-statuses.ts';
import { businessMonthStartInstant } from '../_shared/business-date.ts';

const lovableApiKey = Deno.env.get('DEEPSEEK_API_KEY')!;

const MAX_LIMIT = 10;

interface AISuggestion {
  title: string;
  description: string;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
  confidence: number;
  actionType:
    | 'call'
    | 'meeting'
    | 'email'
    | 'follow_up'
    | 'proposal'
    | 'linkedin'
    | 'whatsapp'
    | 'other';
  channel?: 'phone' | 'email' | 'linkedin' | 'whatsapp' | 'in_person' | null;
  suggestedDate: string | null;
  suggestedTime: string | null;
  expectedImpact: string;
  dealClient: string | null;
  dealId: string | null;
  category: 'urgent' | 'growth' | 'retention' | 'prospecting' | 'admin';
}

interface AIResult {
  insight: string;
  summary: { totalDeals: number; atRisk: number; goalProgress: number };
  suggestions: AISuggestion[];
}

const fallback = (msg: string): AIResult => ({
  insight: msg,
  summary: { totalDeals: 0, atRisk: 0, goalProgress: 0 },
  suggestions: [],
});

Deno.serve(
  withRequestId('next-best-action', async (req, _ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    // Rate limit por IP — endpoint de IA consome créditos (função não autentica chamador)
    const rl = enforceRateLimit(req, {
      name: 'next-best-action',
      limit: 30,
      windowSeconds: 60,
    });
    if (rl) return rl;

    try {
      // Exige JWT válido: sem isso a function rodava como service_role para qualquer chamador com a anon key.
      const caller = await getUserClient(req);

      const body = await req.json();
      const { salespersonId, limit = 5 } = body as {
        salespersonId: string;
        limit?: number;
      };

      const errs = collectErrors([validateUUID(salespersonId, 'salespersonId', true)]);
      if (errs.length) return validationErrorResponse(errs, corsHeaders);

      const safeLimit = Math.min(Math.max(1, Number(limit) || 5), MAX_LIMIT);

      const supabase = getServiceClient(
        'lê pipeline completo do vendedor alvo para gerar sugestões de IA'
      );

      // Só o próprio vendedor (ou admin/manager) pode pedir sugestões sobre sua carteira.
      const { data: callerSp } = await supabase
        .from('salespeople')
        .select('id')
        .eq('auth_user_id', caller.userId)
        .maybeSingle();
      if (callerSp?.id !== salespersonId) {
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
      }
      const now = Date.now();
      const todayIso = new Date().toISOString();

      // Parallel context fetch
      const [
        spRes,
        dealsRes,
        tasksRes,
        activitiesRes,
        outcomesRes,
        goalRes,
        monthlyRes,
        enrollmentsRes,
        accountsRes,
        leadScoresRes,
      ] = await Promise.all([
        supabase
          .from('salespeople')
          .select('id, name, role')
          .eq('id', salespersonId)
          .maybeSingle(),
        supabase
          .from('sales')
          .select('id, client_name, product_name, amount, status, created_at, updated_at')
          .eq('eh_teste', false)
          .eq('salesperson_id', salespersonId)
          .in('status', [...OPEN_SALE_STATUSES])
          .order('updated_at', { ascending: true })
          .limit(25),
        supabase
          .from('tasks')
          .select('id, title, task_type, priority, due_date, status, sale_id')
          .eq('salesperson_id', salespersonId)
          .neq('status', 'completed')
          .neq('status', 'cancelled')
          .order('due_date', { ascending: true })
          .limit(15),
        supabase
          .from('activities')
          .select('id, activity_type, outcome, created_at, sale_id')
          .is('deleted_at', null)
          .eq('salesperson_id', salespersonId)
          .order('created_at', { ascending: false })
          .limit(40),
        supabase
          .from('deal_outcomes')
          .select('outcome, reason, created_at')
          .eq('salesperson_id', salespersonId)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('sales_goals')
          .select('goal_amount, month')
          .eq('salesperson_id', salespersonId)
          .order('month', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('sales')
          .select('amount, updated_at')
          .eq('eh_teste', false)
          .eq('salesperson_id', salespersonId)
          .in('status', [...WON_SALE_STATUSES])
          .gte('updated_at', businessMonthStartInstant().toISOString()),
        supabase
          .from('sequence_enrollments')
          .select('id, status, current_step, sequence_id, contact_id, next_action_at')
          .eq('salesperson_id', salespersonId)
          .eq('status', 'active')
          .limit(10)
          .then(
            r => r,
            () => ({ data: [], error: null })
          ),
        supabase
          .from('accounts')
          .select('id, name, health_status, account_score, tier, updated_at')
          .eq('owner_id', salespersonId)
          .in('health_status', ['at_risk', 'critical'])
          .limit(10)
          .then(
            r => r,
            () => ({ data: [], error: null })
          ),
        supabase
          .from('lead_scores')
          .select('client_id, score, temperature, updated_at')
          .order('updated_at', { ascending: false })
          .limit(20)
          .then(
            r => r,
            () => ({ data: [], error: null })
          ),
      ]);

      const salesperson = spRes.data;
      if (!salesperson) {
        return new Response(JSON.stringify(fallback('Vendedor não encontrado.')), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const deals = dealsRes.data ?? [];
      const tasks = tasksRes.data ?? [];
      const activities = activitiesRes.data ?? [];
      const outcomes = outcomesRes.data ?? [];
      const enrollments = enrollmentsRes.data ?? [];
      const atRiskAccounts = accountsRes.data ?? [];
      const leadScores = leadScoresRes.data ?? [];

      const totalRevenue = (monthlyRes.data ?? []).reduce(
        (s, r) => s + Number(r.amount || 0),
        0
      );
      const goalAmount = Number(goalRes.data?.goal_amount || 0);
      const goalProgress = goalAmount > 0 ? (totalRevenue / goalAmount) * 100 : 0;

      // Compute sentiment from recent activity outcomes
      const recent = activities.slice(0, 10);
      const positive = recent.filter(
        a => a.outcome === 'positive' || a.outcome === 'success'
      ).length;
      const negative = recent.filter(
        a => a.outcome === 'negative' || a.outcome === 'failed'
      ).length;
      const sentiment =
        positive > negative ? 'positive' : negative > positive ? 'negative' : 'neutral';

      const stagnant = deals.filter(d => {
        const days = (now - new Date(d.updated_at).getTime()) / 86400000;
        return days > 7;
      });

      const last7d = activities.filter(
        a => (now - new Date(a.created_at).getTime()) / 86400000 <= 7
      );

      const enrichedDeals = deals.map(d => ({
        id: d.id,
        client: d.client_name,
        product: d.product_name,
        value: Number(d.amount || 0),
        status: d.status,
        daysSinceUpdate: Math.floor((now - new Date(d.updated_at).getTime()) / 86400000),
      }));

      const systemPrompt = `Você é um Sales Coach sênior B2B com expertise em metodologias SPIN, MEDDIC e Challenger Sale. Analise dados do vendedor e gere recomendações ALTAMENTE CONTEXTUALIZADAS via tool calling.

REGRAS DE OURO:
1. Cada sugestão deve ter rationale (POR QUÊ baseado em dados específicos), confidence (0-1), data sugerida
2. Priorize por: (a) deals estagnados de alto valor, (b) accounts at_risk, (c) goal gap, (d) cadências paradas
3. Inclua canal recomendado e impacto esperado em receita ou pipeline health
4. Categorize: urgent / growth / retention / prospecting / admin
5. Use português brasileiro, seja específico (cite nomes, valores, dias)
6. Datas sugeridas: ISO YYYY-MM-DD a partir de ${todayIso.slice(0, 10)}
7. Gere ${safeLimit} sugestões priorizadas`;

      const userPrompt = `VENDEDOR: ${salesperson.name} (${salesperson.role || 'vendedor'})

📊 PERFORMANCE
- Meta mensal: R$ ${goalAmount.toLocaleString('pt-BR')} | Realizado: R$ ${totalRevenue.toLocaleString('pt-BR')} (${goalProgress.toFixed(1)}%)
- Atividades últimos 7d: ${last7d.length} | Sentiment: ${sentiment}
- Deals ativos: ${deals.length} | Estagnados (>7d): ${stagnant.length}

💼 PIPELINE (top 15 por estagnação)
${
  enrichedDeals
    .slice(0, 15)
    .map(
      d =>
        `- [${d.id.slice(0, 8)}] ${d.client} • ${d.product} • R$ ${d.value.toLocaleString('pt-BR')} • ${d.status} • ${d.daysSinceUpdate}d sem update`
    )
    .join('\n') || '(vazio)'
}

⚠️ ACCOUNTS EM RISCO
${atRiskAccounts.map(a => `- ${a.name} (${a.health_status}, score ${a.account_score}, tier ${a.tier})`).join('\n') || '(nenhum)'}

📋 TAREFAS PENDENTES (${tasks.length})
${
  tasks
    .slice(0, 8)
    .map(t => `- [${t.priority}] ${t.title} (${t.task_type}) → ${t.due_date}`)
    .join('\n') || '(nenhuma)'
}

📈 CADÊNCIAS ATIVAS: ${enrollments.length}

🎯 RESULTADOS RECENTES
${outcomes.map(o => `- ${o.outcome.toUpperCase()}: ${o.reason || '-'}`).join('\n') || '(nenhum)'}

🔥 LEAD SCORES TOP
${
  leadScores
    .slice(0, 5)
    .map(l => `- score ${l.score} (${l.temperature})`)
    .join('\n') || '(nenhum)'
}

Gere ${safeLimit} próximas melhores ações usando a tool generate_next_best_actions.`;

      const tools = [
        {
          type: 'function',
          function: {
            name: 'generate_next_best_actions',
            description:
              'Gera recomendações estratégicas contextualizadas para o vendedor',
            parameters: {
              type: 'object',
              properties: {
                insight: {
                  type: 'string',
                  description: 'Insight executivo (1-2 frases) sobre o estado geral',
                },
                summary: {
                  type: 'object',
                  properties: {
                    totalDeals: { type: 'number' },
                    atRisk: { type: 'number' },
                    goalProgress: { type: 'number' },
                  },
                  required: ['totalDeals', 'atRisk', 'goalProgress'],
                  additionalProperties: false,
                },
                suggestions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      rationale: {
                        type: 'string',
                        description: 'POR QUÊ esta ação, citando dados específicos',
                      },
                      priority: { type: 'string', enum: ['high', 'medium', 'low'] },
                      confidence: { type: 'number', minimum: 0, maximum: 1 },
                      actionType: {
                        type: 'string',
                        enum: [
                          'call',
                          'meeting',
                          'email',
                          'follow_up',
                          'proposal',
                          'linkedin',
                          'whatsapp',
                          'other',
                        ],
                      },
                      channel: {
                        type: ['string', 'null'],
                        enum: [
                          'phone',
                          'email',
                          'linkedin',
                          'whatsapp',
                          'in_person',
                          null,
                        ],
                      },
                      suggestedDate: {
                        type: ['string', 'null'],
                        description: 'YYYY-MM-DD',
                      },
                      suggestedTime: { type: ['string', 'null'], description: 'HH:MM' },
                      expectedImpact: {
                        type: 'string',
                        description: 'Impacto esperado em pipeline ou receita',
                      },
                      dealClient: { type: ['string', 'null'] },
                      dealId: { type: ['string', 'null'] },
                      category: {
                        type: 'string',
                        enum: ['urgent', 'growth', 'retention', 'prospecting', 'admin'],
                      },
                    },
                    required: [
                      'title',
                      'description',
                      'rationale',
                      'priority',
                      'confidence',
                      'actionType',
                      'expectedImpact',
                      'category',
                    ],
                    additionalProperties: false,
                  },
                },
              },
              required: ['insight', 'summary', 'suggestions'],
              additionalProperties: false,
            },
          },
        },
      ];

      const aiResponse = await fetchWithTimeout(
        LOVABLE_AI_CHAT_COMPLETIONS_URL,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...AI_CHAT_DEFAULTS,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            tools,
            tool_choice: {
              type: 'function',
              function: { name: 'generate_next_best_actions' },
            },
          }),
        }
      );

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error('AI gateway error:', aiResponse.status, errText);
        if (aiResponse.status === 429) {
          return new Response(
            JSON.stringify({
              error: 'Limite de requisições excedido. Tente novamente em alguns minutos.',
            }),
            {
              status: 429,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        if (aiResponse.status === 402) {
          return new Response(
            JSON.stringify({ error: 'Créditos insuficientes no workspace Lovable AI.' }),
            {
              status: 402,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        throw new Error(`AI request failed: ${aiResponse.status}`);
      }

      const aiData = await aiResponse.json();
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      if (!toolCall?.function?.arguments) {
        console.error('No tool call returned:', JSON.stringify(aiData));
        return new Response(
          JSON.stringify(fallback('IA não retornou recomendações estruturadas.')),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      let result: AIResult;
      try {
        result = JSON.parse(toolCall.function.arguments);
      } catch (e) {
        console.error('Failed to parse tool args:', e);
        return new Response(
          JSON.stringify(fallback('Falha ao interpretar resposta da IA.')),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      // Normalize + enrich suggestions to guarantee complete payload to UI
      const inferCategory = (s: Partial<AISuggestion>): AISuggestion['category'] => {
        if (s.priority === 'high') return 'urgent';
        if (s.actionType === 'email' || s.actionType === 'linkedin') return 'prospecting';
        if (s.actionType === 'proposal' || s.actionType === 'meeting') return 'growth';
        return 'growth';
      };

      result.suggestions = (result.suggestions || []).map(s => {
        const matchedDeal = s.dealId
          ? deals.find(d => d.id === s.dealId || d.id.startsWith(s.dealId!.slice(0, 8)))
          : s.dealClient
            ? deals.find(d => d.client_name === s.dealClient)
            : null;
        return {
          ...s,
          rationale:
            s.rationale ||
            (matchedDeal
              ? `Deal "${matchedDeal.client_name}" • R$ ${Number(matchedDeal.amount || 0).toLocaleString('pt-BR')} • status ${matchedDeal.status}.`
              : 'Baseado no contexto atual do pipeline.'),
          confidence: Math.max(0, Math.min(1, Number(s.confidence) || 0.75)),
          category: s.category || inferCategory(s),
          channel:
            s.channel ||
            (s.actionType === 'call'
              ? 'phone'
              : s.actionType === 'email'
                ? 'email'
                : null),
          suggestedDate: s.suggestedDate || todayIso.slice(0, 10),
          suggestedTime: s.suggestedTime || null,
          expectedImpact:
            s.expectedImpact ||
            (matchedDeal
              ? `Avançar oportunidade de R$ ${Number(matchedDeal.amount || 0).toLocaleString('pt-BR')}.`
              : 'Fortalecer pipeline e velocidade comercial.'),
          dealClient: s.dealClient || matchedDeal?.client_name || null,
          dealId: s.dealId || matchedDeal?.id || null,
        };
      });

      if (!result.summary) {
        result.summary = {
          totalDeals: deals.length,
          atRisk: stagnant.length + atRiskAccounts.length,
          goalProgress: Math.round(goalProgress),
        };
      } else {
        const gp = Number(result.summary.goalProgress);
        result.summary.goalProgress =
          gp > 0 && gp <= 1 ? Math.round(gp * 100) : Math.round(gp);
      }

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const msg = error instanceof Error ? error.message : 'Unknown error';
      console.error('next-best-action error:', error);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  })
);
