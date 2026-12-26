import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import {
  EntradaAnalyzeWinLoss,
  lerEntradaInterna,
} from '../_shared/entrada-interna.ts';
import { fetchWithTimeout } from '../_shared/fetch-with-timeout.ts';
import { enforceRateLimit, rateLimitUserKey } from '../_shared/rate-limit.ts';
import { getUserClient, UnauthorizedError } from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { LOVABLE_AI_CHAT_COMPLETIONS_URL, AI_CHAT_DEFAULTS } from '../_shared/ai-gateway.ts';
import { motivoCanonico } from '../_shared/motivos-de-perda.ts';
import {
  isLostSaleStatus,
  LOST_SALE_STATUSES,
  WON_SALE_STATUSES,
} from '../_shared/sale-statuses.ts';


interface SaleRow {
  id: string;
  status: string;
  amount: number | null;
  stage: string | null;
  segment: string | null;
  notes: string | null;
  loss_reason: string | null;
  competitor_name: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

const LOVABLE_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');

async function classifyWithAI(
  notes: string,
  outcome: string
): Promise<{ primary: string; secondary: string[]; competitor: string | null }> {
  if (!LOVABLE_API_KEY || !notes || notes.length < 10) {
    return {
      primary: outcome === 'won' ? 'Não classificado' : 'Não informado',
      secondary: [],
      competitor: null,
    };
  }
  try {
    const resp = await fetchWithTimeout(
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
            {
              role: 'system',
              content:
                'Você classifica motivos de vitória/derrota de deals B2B em PT-BR. Responda APENAS via tool call.',
            },
            {
              role: 'user',
              content: `Outcome: ${outcome}\nNotas: ${notes.slice(0, 1500)}`,
            },
          ],
          tools: [
            {
              type: 'function',
              function: {
                name: 'classify_outcome',
                description: 'Classifica motivo do outcome',
                parameters: {
                  type: 'object',
                  properties: {
                    primary_reason: {
                      type: 'string',
                      description:
                        'Motivo principal em 2-4 palavras (ex: Preço alto, Bom relacionamento, Sem orçamento)',
                    },
                    secondary_reasons: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Até 3 motivos adicionais',
                    },
                    competitor: {
                      type: 'string',
                      description: 'Nome do concorrente mencionado, ou string vazia',
                    },
                  },
                  required: ['primary_reason', 'secondary_reasons', 'competitor'],
                },
              },
            },
          ],
          tool_choice: { type: 'function', function: { name: 'classify_outcome' } },
        }),
      }
    );
    if (!resp.ok) throw new Error(`AI ${resp.status}`);
    const data = await resp.json();
    const args = JSON.parse(
      data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments ?? '{}'
    );
    return {
      primary: args.primary_reason || 'Não classificado',
      secondary: Array.isArray(args.secondary_reasons)
        ? args.secondary_reasons.slice(0, 3)
        : [],
      competitor: args.competitor && args.competitor.length > 0 ? args.competitor : null,
    };
  } catch (e) {
    console.error('AI classify error', e);
    return { primary: 'Não classificado', secondary: [], competitor: null };
  }
}

function inferSegment(amount: number | null): string {
  if (!amount) return 'smb';
  if (amount >= 100000) return 'enterprise';
  if (amount >= 25000) return 'mid';
  return 'smb';
}

/**
 * Quem pode chamar: admin/manager (JWT de usuário) ou o cron
 * analyze-win-loss-daily (service_role/anon + X-Cron-Secret).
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
): Promise<{ caller: Awaited<ReturnType<typeof getUserClient>> | null; erro?: 'unauthorized' }> {
  try {
    return { caller: await getUserClient(req) };
  } catch (e) {
    if (!(e instanceof UnauthorizedError)) throw e;
    const autorizadoCron = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await admin
        .from('_internal_secrets')
        .select('value')
        .eq('key', 'coaching_cron_secret')
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value;
    });
    if (!autorizadoCron) return { caller: null, erro: 'unauthorized' };
    return { caller: null };
  }
}

Deno.serve(
  withRequestId('analyze-win-loss', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    // Rate limit por usuário autenticado (fallback: IP) — endpoint de IA consome créditos
    const rl = enforceRateLimit(req, {
      name: 'analyze-win-loss',
      limit: 20,
      windowSeconds: 60,
      key: rateLimitUserKey(req),
    });
    if (rl) return rl;
    try {
      const admin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );

      // A allowlist de trigger_internal_edge_job já restringe quem agenda o cron.
      const { caller, erro } = await decideCaller(req, admin as unknown as AdminSecretReader);
      if (erro === 'unauthorized') throw new UnauthorizedError('invalid_or_expired_token');

      // Mode: explain — returns AI explanation for a single insight, no DB writes.
      const entrada = await lerEntradaInterna(req, EntradaAnalyzeWinLoss, {
        requestId: ctx.requestId,
        corsHeaders,
      });
      if (!entrada.ok) return entrada.resposta;
      const body = entrada.dados;

      if (body.mode === 'explain') {
        if (!LOVABLE_API_KEY) {
          return new Response(
            JSON.stringify({ explanation: 'IA indisponível no momento.' }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        try {
          const r = await fetchWithTimeout(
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
                  {
                    role: 'system',
                    content:
                      "Você explica insights de Win/Loss em PT-BR de forma direta e acionável. Use 3-5 frases curtas. Use **negrito** para destacar 1-2 termos-chave. Termine com uma recomendação prática iniciada com 'Recomendação:'.",
                  },
                  {
                    role: 'user',
                    content: `Insight: ${body.title ?? ''}\nDescrição: ${body.description ?? ''}\n\nExplique por que esse padrão acontece e como agir.`,
                  },
                ],
              }),
            }
          );
          if (!r.ok) throw new Error(`AI ${r.status}`);
          const j = await r.json();
          const explanation =
            j.choices?.[0]?.message?.content ?? 'Sem explicação disponível.';
          return new Response(JSON.stringify({ explanation }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        } catch (e) {
          console.error('explain error', e);
          return new Response(
            JSON.stringify({ explanation: 'Falha ao gerar explicação.' }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Recompute win/loss de todas as vendas da organização + escrita em
      // win_loss_analyses: restrito a admin/manager quando vem de usuário.
      if (caller) {
        const { data: isManager, error: roleError } = await caller.client.rpc(
          'is_admin_or_manager' as never,
          { _user_id: caller.userId } as never
        );
        if (roleError) throw roleError;
        if (!isManager) {
          return new Response(JSON.stringify({ error: 'forbidden' }), {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }

      const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
      const { data: sales, error } = await admin
        .from('sales')
        .select(
          'id,status,amount,stage,segment,notes,loss_reason,competitor_name,created_at,updated_at,closed_at'
        )
        .in('status', [...WON_SALE_STATUSES, ...LOST_SALE_STATUSES])
        .gte('updated_at', since)
        .limit(500);
      if (error) throw error;

      const analysisRows: Record<string, unknown>[] = [];
      const analyzedAt = new Date().toISOString();

      // AI calls are inherently sequential per-sale; DB writes are collected and batched after
      for (const s of (sales as SaleRow[] | null) ?? []) {
        const outcome = isLostSaleStatus(s.status) ? 'lost' : 'won';
        const closedAt = s.closed_at ?? s.updated_at;
        const cycleDays = closedAt
          ? (new Date(closedAt).getTime() - new Date(s.created_at).getTime()) / 86400000
          : null;

        // Lista do dono (Valor, Prazo, Atendimento, Desistiu da compra); motivo
        // gravado com a lista antiga é traduzido, texto desconhecido segue igual.
        let primary = outcome === 'lost' ? (motivoCanonico(s.loss_reason) ?? '') : '';
        let secondary: string[] = [];
        let competitor = s.competitor_name ?? null;

        if (!primary || (s.notes && s.notes.length > 50)) {
          const ai = await classifyWithAI(s.notes ?? '', outcome);
          if (!primary) primary = ai.primary;
          secondary = ai.secondary;
          if (!competitor) competitor = ai.competitor;
        }

        analysisRows.push({
          sale_id: s.id,
          outcome,
          primary_reason:
            primary || (outcome === 'won' ? 'Não classificado' : 'Não informado'),
          secondary_reasons: secondary,
          competitor,
          lost_stage: outcome === 'lost' ? s.stage : null,
          cycle_days: cycleDays,
          amount: s.amount,
          segment: s.segment ?? inferSegment(s.amount),
          analyzed_at: analyzedAt,
        });
      }

      // Single batch upsert — replaces N individual upserts inside the loop
      if (analysisRows.length > 0) {
        const { error: upsertErr } = await admin
          .from('win_loss_analyses')
          .upsert(analysisRows, { onConflict: 'sale_id' });
        if (upsertErr) console.error('win_loss_analyses upsert error:', upsertErr);
      }
      const processed = analysisRows.length;

      return new Response(JSON.stringify({ ok: true, processed }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      console.error('analyze-win-loss error', e);
      return new Response(
        JSON.stringify({ error: e instanceof Error ? e.message : 'Unknown' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  })
);
