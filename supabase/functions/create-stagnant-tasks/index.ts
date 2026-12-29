import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { chunkedIn } from '../_shared/chunked-in.ts';
import { toBusinessDate } from '../_shared/business-date.ts';
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { errorEnvelope } from '../_shared/http-envelope.ts';
import { OPEN_SALE_STATUSES } from '../_shared/sale-statuses.ts';

Deno.serve(
  withRequestId('create-stagnant-tasks', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Bypass de RLS necessário: varre sales e cria tasks de toda a equipe.
      // Criado antes do gate porque é por ele que o segredo compartilhado do
      // pg_cron é lido (mesma ordem de check-lead-sla/index.ts:35-47); nenhuma
      // operação privilegiada roda antes da autorização abaixo.
      const supabase = getServiceClient(
        'criacao de tarefas estagnadas cobre deals de toda a equipe'
      );

      // Autorização: job interno do pg_cron (service_role/X-Cron-Secret) OU
      // usuário com papel admin/manager. O cron precisa vir primeiro porque o
      // agendador manda `Bearer <anon key>` + X-Cron-Secret
      // (public.post_internal_edge_job) e `getUserClient` recusa esse crachá por
      // desenho (auth-client.ts:53-60) — exigir JWT humano antes fazia o job
      // diário das 8h responder 401.
      try {
        const autorizado = await isAuthorizedCronRequest(req, async () => {
          const { data, error } = await supabase
            .from('_internal_secrets')
            .select('value')
            .eq('key', 'coaching_cron_secret')
            .maybeSingle();
          if (error) throw error;
          return (data as { value?: string | null } | null)?.value;
        });
        if (!autorizado) {
          const caller = await getUserClient(req);
          const { data: isPrivileged, error: roleError } = await caller.client.rpc(
            'is_admin_or_manager' as never,
            { _user_id: caller.userId } as never
          );
          if (roleError) throw roleError;
          if (!isPrivileged) {
            return errorEnvelope('FORBIDDEN', 'forbidden', {
              requestId: ctx.requestId,
            });
          }
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return errorEnvelope('UNAUTHORIZED', 'unauthorized', {
            requestId: ctx.requestId,
          });
        }
        // Segredo indisponível (store fora do ar) não vira autorização: o gate
        // falha fechado com 503, igual ao modelo de check-lead-sla.
        ctx.log('error', 'authorization_failed', {
          error: error instanceof Error ? error.message : String(error),
        });
        return errorEnvelope('INTERNAL_ERROR', 'authorization_unavailable', {
          status: 503,
          requestId: ctx.requestId,
        });
      }

      // Get stagnant threshold from notification preferences (default 14 days)
      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('stagnant_threshold_days')
        .limit(1)
        .maybeSingle();

      // action=analyze devolve a lista sem criar nada: e o que alimenta a
      // inbox "Deals Esquecidos". Sem a acao, o comportamento e o de sempre.
      let action = 'create';
      let thresholdOverride: number | null = null;
      if (req.method === 'POST') {
        try {
          const body = await req.json();
          if (body?.action === 'analyze') action = 'analyze';
          // O select de dias da inbox so afeta a LEITURA; a criacao continua
          // presa ao que o gestor configurou em notification_preferences.
          const raw = Number(body?.threshold_days);
          if (
            action === 'analyze' &&
            Number.isFinite(raw) &&
            raw >= 1 &&
            raw <= 365
          ) {
            thresholdOverride = Math.floor(raw);
          }
        } catch {
          // corpo vazio = criacao (cron e botao da pagina Tarefas)
        }
      }

      const stagnantDays =
        thresholdOverride ?? prefs?.stagnant_threshold_days ?? 14;
      const stagnantDate = new Date();
      stagnantDate.setDate(stagnantDate.getDate() - stagnantDays);

      console.info(
        `Checking for deals stagnant for more than ${stagnantDays} days (since ${stagnantDate.toISOString()})`
      );

      // Deals parados = status ABERTO apenas — .neq('completed') marcava
      // também vendas ganhas (won/closed) e perdidas como estagnadas.
      const { data: stagnantDeals, error: dealsError } = await supabase
        .from('sales')
        .select(
          'id, client_name, product_name, amount, status, salesperson_id, updated_at'
        )
        .eq('eh_teste', false)
        .lt('updated_at', stagnantDate.toISOString())
        .in('status', [...OPEN_SALE_STATUSES])
        .order('updated_at', { ascending: true })
        .limit(5000);

      if (dealsError) {
        console.error('Error fetching stagnant deals:', dealsError);
        throw dealsError;
      }

      console.info(`Found ${stagnantDeals?.length || 0} stagnant deals`);

      if (!stagnantDeals || stagnantDeals.length === 0) {
        return new Response(
          JSON.stringify({
            message: 'No stagnant deals found',
            tasksCreated: 0,
            ...(action === 'analyze' ? { deals: [], thresholdDays: stagnantDays } : {}),
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check for existing tasks for these deals to avoid duplicates
      const dealIds = stagnantDeals.map(d => d.id);
      const today = toBusinessDate();

      // Chunked to avoid PostgREST URL overflow when there are hundreds of stagnant deals
      const existingTasks = await chunkedIn<{ sale_id: string }>(
        dealIds,
        chunk =>
          supabase
            .from('tasks')
            .select('sale_id')
            .in('sale_id', chunk)
            .gte('due_date', today)
            .neq('status', 'completed')
            .neq('status', 'cancelled'),
        { label: 'tasks lookup' }
      );

      const existingDealIds = new Set(existingTasks.map(t => t.sale_id));

      if (action === 'analyze') {
        const nowMs = Date.now();
        return new Response(
          JSON.stringify({
            message: `Analisados ${stagnantDeals.length} deals estagnados`,
            tasksCreated: 0,
            stagnantDealsFound: stagnantDeals.length,
            dealsAlreadyWithTasks: existingDealIds.size,
            thresholdDays: stagnantDays,
            deals: stagnantDeals.map(d => ({
              ...d,
              days_stagnant: Math.floor(
                (nowMs - new Date(d.updated_at).getTime()) / (1000 * 60 * 60 * 24)
              ),
              has_task: existingDealIds.has(d.id),
            })),
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Filter out deals that already have pending tasks
      const dealsNeedingTasks = stagnantDeals.filter(d => !existingDealIds.has(d.id));

      console.info(
        `Creating tasks for ${dealsNeedingTasks.length} deals (${existingDealIds.size} already have tasks)`
      );

      // Create follow-up tasks for stagnant deals
      const tasksToCreate = dealsNeedingTasks.map(deal => {
        const daysSinceUpdate = Math.floor(
          (Date.now() - new Date(deal.updated_at).getTime()) / (1000 * 60 * 60 * 24)
        );

        // Dona da tarefa = vendedor do deal, nunca quem chamou. É a mesma regra
        // dos dois caminhos, então o cron (sem humano) cria exatamente as tarefas
        // que o gestor criaria pela tela — nenhum dado novo depende do chamador.
        return {
          title: `Follow-up: ${deal.client_name}`,
          description: `Deal estagnado há ${daysSinceUpdate} dias. Produto: ${deal.product_name}. Valor: R$ ${Number(deal.amount).toLocaleString('pt-BR')}. Status atual: ${deal.status}`,
          salesperson_id: deal.salesperson_id,
          sale_id: deal.id,
          priority: daysSinceUpdate > stagnantDays * 2 ? 'high' : 'medium',
          status: 'pending',
          task_type: 'follow_up',
          due_date: today,
        };
      });

      if (tasksToCreate.length > 0) {
        const { error: insertError } = await supabase.from('tasks').insert(tasksToCreate);

        if (insertError) {
          console.error('Error creating tasks:', insertError);
          throw insertError;
        }
      }

      console.info(`Successfully created ${tasksToCreate.length} tasks`);

      return new Response(
        JSON.stringify({
          message: `Created ${tasksToCreate.length} follow-up tasks for stagnant deals`,
          tasksCreated: tasksToCreate.length,
          stagnantDealsFound: stagnantDeals.length,
          dealsAlreadyWithTasks: existingDealIds.size,
          thresholdDays: stagnantDays,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error in create-stagnant-tasks function:', error);
      return errorEnvelope('INTERNAL_ERROR', errorMessage, {
        requestId: ctx.requestId,
      });
    }
  })
);
