import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { getServiceClient, getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { usaClientDoUsuario } from "../_shared/auth-client-canary.ts";
import { recommendedAction } from "./recommended-action.ts";
import { fatorDeSuporte, TICKET_ABERTO } from "./fator-suporte.ts";

// Preenchido pelo runtime da Edge Function no deploy; a flag do canario SEC-08
// deriva deste nome, entao nao pode ser digitado a mao aqui.
const FUNCTION_NAME = "customer-success-hub";

interface HealthFactor {
  label: string;
  status: 'good' | 'warning' | 'bad';
  value: string;
}

interface AccountHealth {
  account_id: string;
  account_name: string;
  tier: string;
  health_status: string;
  health_score: number;
  churn_risk: 'low' | 'medium' | 'high' | 'critical';
  expansion_potential: number;
  days_since_last_activity: number;
  total_revenue: number;
  recommended_action: string;
  health_factors?: HealthFactor[];
}

Deno.serve(withRequestId("customer-success-hub", async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  // Autorização: exige usuário autenticado com papel admin/manager (dashboard agrega dados de todas as contas).
  let caller: Awaited<ReturnType<typeof getUserClient>>;
  try {
    try {
      caller = await getUserClient(req);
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
      console.error("customer-success-hub authorization failed:", error);
      return new Response(JSON.stringify({ error: "authorization_unavailable" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Bypass de RLS deliberado e delimitado: o dashboard agrega dados de TODAS
    // as contas, e as policies de accounts/support_tickets/... liberam so o que
    // e do proprio vendedor. Chamada depois da autorizacao acima, nunca antes.
    //
    // SEC-08 canario: com USE_USER_CLIENT_CUSTOMER_SUCCESS_HUB ligada, este
    // bypass vira client do usuario (RLS vale) sem deploy - o interruptor que o
    // playbook SEC-08 pede. Ver _shared/auth-client.ts e auth-client-canary.ts.
    const supabase = usaClientDoUsuario(FUNCTION_NAME, Deno.env.toObject())
      ? caller.client
      : getServiceClient(
          "customer-success-hub agrega todas as contas para admin/manager; RLS por vendedor esconderia o resto",
        );

    const { data: accounts } = await supabase
      .from('accounts')
      .select('id, name, tier, health_status, account_score, annual_revenue, updated_at')
      .order('annual_revenue', { ascending: false, nullsFirst: false })
      .limit(100);

    if (!accounts) {
      return new Response(JSON.stringify({ accounts: [], summary: {} }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Batch-fetch latest activity date per account — replaces N serial queries
    const accountIds = accounts.map(a => a.id);
    const allActivities = await chunkedIn<{ account_id: string; occurred_at: string }>(
      accountIds,
      (chunk) => supabase.from('account_activities').select('account_id, occurred_at').in('account_id', chunk).order('occurred_at', { ascending: false }).limit(chunk.length * 50),
      { parallel: true, label: 'customer-success-hub.activities' },
    );
    // Tickets de suporte por conta. A #847 removeu o fator "Suporte" alegando
    // que nao havia fonte; havia — support_tickets, ja consultada pela
    // customer-success-360. Aqui ele volta medido.
    const allTickets = await chunkedIn<{ account_id: string; status: string; priority: string }>(
      accountIds,
      (chunk) => supabase.from('support_tickets').select('account_id, status, priority').in('account_id', chunk),
      { parallel: true, label: 'customer-success-hub.tickets' },
    );
    const ticketsPorConta = new Map<string, { abertos: number; urgentes: number }>();
    for (const t of allTickets) {
      if (!TICKET_ABERTO.includes(t.status)) continue;
      const cur = ticketsPorConta.get(t.account_id) ?? { abertos: 0, urgentes: 0 };
      cur.abertos += 1;
      if (t.priority === 'urgent') cur.urgentes += 1;
      ticketsPorConta.set(t.account_id, cur);
    }

    const lastActivityByAccount = new Map<string, string>();
    for (const act of allActivities) {
      const cur = lastActivityByAccount.get(act.account_id);
      if (!cur || act.occurred_at > cur) lastActivityByAccount.set(act.account_id, act.occurred_at);
    }

    const now = Date.now();
    const enriched: AccountHealth[] = accounts.map(acc => {
        const lastOccurredAt = lastActivityByAccount.get(acc.id);
        const lastDate = lastOccurredAt
          ? new Date(lastOccurredAt).getTime()
          : new Date(acc.updated_at).getTime();
        const daysSince = Math.floor((now - lastDate) / (1000 * 60 * 60 * 24));

        const score = acc.account_score ?? 50;
        let churnRisk: AccountHealth['churn_risk'] = 'low';
        if (daysSince > 90 || score < 30) churnRisk = 'critical';
        else if (daysSince > 60 || score < 50) churnRisk = 'high';
        else if (daysSince > 30 || score < 70) churnRisk = 'medium';

        const expansionPotential = Math.max(
          0,
          Math.min(100, score - daysSince + (acc.tier === 'enterprise' ? 20 : 0))
        );

        // Antes: `const action = 'Manter cadência regular'` — a MESMA frase
        // para toda conta do sistema, exibida na tela como se fosse plano por
        // conta. Agora cada frase cita os números medidos desta conta.
        const action = recommendedAction({ churnRisk, daysSince, score, expansionPotential });

        // O fator 'Suporte' era `{ status: 'good', value: 'Normal' }` fixo:
        // não existe fonte de dado de suporte neste sistema, então afirmar
        // que o suporte está normal é inventar. Saiu.
        //
        // 'Score da conta' entra no lugar com o número real de account_score,
        // e o rótulo diz o que é — o antigo 'Sentimento' derivava do mesmo
        // account_score, não de sentimento nenhum.
        const factors: HealthFactor[] = [
          {
            label: 'Atividade',
            status: daysSince > 30 ? 'bad' : daysSince > 14 ? 'warning' : 'good',
            value: `${daysSince}d`,
          },
          {
            label: 'Score da conta',
            status: score < 40 ? 'bad' : score < 70 ? 'warning' : 'good',
            value: `${score}/100`,
          },
          fatorDeSuporte(ticketsPorConta.get(acc.id) ?? { abertos: 0, urgentes: 0 }),
        ];

        return {
          account_id: acc.id,
          account_name: acc.name,
          tier: acc.tier,
          health_status: acc.health_status,
          health_score: score,
          churn_risk: churnRisk,
          expansion_potential: expansionPotential,
          days_since_last_activity: daysSince,
          total_revenue: acc.annual_revenue ?? 0,
          recommended_action: action,
          health_factors: factors,
        };
      });

    const summary = {
      total_accounts: enriched.length,
      at_risk: enriched.filter(
        a => a.churn_risk === 'high' || a.churn_risk === 'critical'
      ).length,
      critical: enriched.filter(a => a.churn_risk === 'critical').length,
      expansion_ready: enriched.filter(a => a.expansion_potential > 70).length,
      total_revenue_at_risk: enriched
        .filter(a => a.churn_risk === 'high' || a.churn_risk === 'critical')
        .reduce((sum, a) => sum + a.total_revenue, 0),
      avg_health_score: Math.round(
        enriched.reduce((s, a) => s + a.health_score, 0) / Math.max(enriched.length, 1)
      ),
    };

    return new Response(JSON.stringify({ accounts: enriched, summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('customer-success-hub error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
}));
