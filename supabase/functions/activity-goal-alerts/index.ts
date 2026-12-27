import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { fetchWithTrace } from '../_shared/fetch-with-timeout.ts';
import { alertFromEmail } from '../_shared/alert-escalation.ts';
import { maskEmail } from '../_shared/pii.ts';
import { toBusinessDate } from '../_shared/business-date.ts';
import { getUserClient, UnauthorizedError } from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { recordResendUnavailable } from '../_shared/resend-unavailable-alert.ts';

interface SalespersonAlert {
  name: string;
  email: string | null;
  progress: number;
  current: { calls: number; emails: number; meetings: number };
  goals: { calls: number; emails: number; meetings: number };
}

Deno.serve(
  withRequestId('activity-goal-alerts', async (req, ctx) => {
    const log = ctx.log;
    const corsHeaders = getCorsHeaders(req);
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      log('info', 'check_started');

      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const resendApiKey = Deno.env.get('RESEND_API_KEY');

      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      // Autorização: chamada interna (service_role/X-Cron-Secret) ou usuário admin/manager.
      try {
        const authorized = await isAuthorizedCronRequest(req, async () => {
          const { data, error } = await supabase
            .from('_internal_secrets')
            .select('value')
            .eq('key', 'coaching_cron_secret')
            .maybeSingle();
          if (error) throw error;
          return (data as { value?: string | null } | null)?.value;
        });
        if (!authorized) {
          const caller = await getUserClient(req);
          const { data: allowed, error: roleError } = await caller.client.rpc(
            'is_admin_or_manager' as never,
            { _user_id: caller.userId } as never
          );
          if (roleError) throw roleError;
          if (!allowed) {
            return new Response(JSON.stringify({ error: 'forbidden' }), {
              status: 403,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
          }
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return new Response(JSON.stringify({ error: 'unauthorized' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        console.error('activity-goal-alerts authorization failed:', error);
        return new Response(JSON.stringify({ error: 'authorization_unavailable' }), {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get today's date range
      const today = new Date();
      const dayStart = new Date(today);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(today);
      dayEnd.setHours(23, 59, 59, 999);

      log('info', 'checking_activities', { date: toBusinessDate(today) });

      // Fetch active salespeople with emails
      const { data: salespeople, error: spError } = await supabase
        .from('salespeople')
        .select('id, name, email')
        .eq('eh_teste', false)
        .eq('is_active', true)
        .limit(500);

      if (spError) {
        log('error', 'salespeople_fetch_failed');
        throw spError;
      }

      // Fetch activity goals
      const { data: goals, error: goalsError } = await supabase
        .from('activity_goals')
        .select('salesperson_id, calls_goal, emails_goal, meetings_goal')
        .limit(500);

      if (goalsError) {
        log('error', 'goals_fetch_failed');
        throw goalsError;
      }

      // Fetch today's activities
      const { data: activities, error: actError } = await supabase
        .from('activities')
        .select('salesperson_id, activity_type')
        .is('deleted_at', null)
        .gte('created_at', dayStart.toISOString())
        .lte('created_at', dayEnd.toISOString())
        .limit(50000);

      if (actError) {
        log('error', 'activities_fetch_failed');
        throw actError;
      }

      // Build O(1) lookup maps
      const goalsMap = new Map((goals ?? []).map(g => [g.salesperson_id, g]));
      const activitiesBySp = new Map<string, { activity_type: string }[]>();
      for (const a of activities ?? []) {
        const bucket = activitiesBySp.get(a.salesperson_id) ?? [];
        bucket.push(a);
        activitiesBySp.set(a.salesperson_id, bucket);
      }

      // Calculate progress and identify those below 50%
      const alertList: SalespersonAlert[] = [];

      for (const sp of salespeople || []) {
        const spGoals = goalsMap.get(sp.id);

        // Skip if no goals configured
        if (!spGoals) {
          log('info', 'no_goals_skip', { salesperson_id: sp.id });
          continue;
        }

        const spActivities = activitiesBySp.get(sp.id) ?? [];

        const currentCalls = spActivities.filter(a => a.activity_type === 'call').length;
        const currentEmails = spActivities.filter(
          a => a.activity_type === 'email'
        ).length;
        const currentMeetings = spActivities.filter(
          a => a.activity_type === 'meeting'
        ).length;

        const goalCalls = spGoals.calls_goal || 0;
        const goalEmails = spGoals.emails_goal || 0;
        const goalMeetings = spGoals.meetings_goal || 0;

        const calcProgress = (current: number, goal: number) =>
          goal > 0 ? (current / goal) * 100 : 100;

        const progressCalls = calcProgress(currentCalls, goalCalls);
        const progressEmails = calcProgress(currentEmails, goalEmails);
        const progressMeetings = calcProgress(currentMeetings, goalMeetings);

        const totalGoals = [goalCalls, goalEmails, goalMeetings].filter(
          g => g > 0
        ).length;
        const overallProgress =
          totalGoals > 0
            ? (progressCalls + progressEmails + progressMeetings) / totalGoals
            : 100;

        log('info', 'progress_computed', {
          salesperson_id: sp.id,
          progress_pct: Math.round(overallProgress),
        });

        // Alert if below 50%
        if (overallProgress < 50) {
          alertList.push({
            name: sp.name,
            email: sp.email,
            progress: overallProgress,
            current: {
              calls: currentCalls,
              emails: currentEmails,
              meetings: currentMeetings,
            },
            goals: { calls: goalCalls, emails: goalEmails, meetings: goalMeetings },
          });
        }
      }

      log('info', 'below_target_found', { count: alertList.length });

      // Send email alerts if there are any and Resend is configured
      if (alertList.length > 0 && resendApiKey) {
        // Get notification preferences email
        const { data: notifPrefs } = await supabase
          .from('notification_preferences')
          .select('email')
          .eq('is_active', true)
          .limit(1);

        const adminEmail = notifPrefs?.[0]?.email;

        if (adminEmail) {
          const subject = `⚠️ Alerta: ${alertList.length} vendedor(es) abaixo da meta de atividades`;
          const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f97316;">⚠️ Alerta: Vendedores Abaixo da Meta</h2>
            <p>Os seguintes vendedores estão com menos de 50% da meta de atividades às 15h:</p>
            <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
              <thead>
                <tr style="background-color: #f3f4f6;">
                  <th style="padding: 12px; text-align: left; border: 1px solid #e5e7eb;">Vendedor</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">Progresso</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">Calls</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">Emails</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">Reuniões</th>
                </tr>
              </thead>
              <tbody>
                ${alertList
                  .map(
                    sp => `
                  <tr>
                    <td style="padding: 12px; border: 1px solid #e5e7eb;">${sp.name}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #e5e7eb; color: #ef4444; font-weight: bold;">${sp.progress.toFixed(0)}%</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">${sp.current.calls}/${sp.goals.calls}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">${sp.current.emails}/${sp.goals.emails}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #e5e7eb;">${sp.current.meetings}/${sp.goals.meetings}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
            <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">
              Este alerta foi enviado automaticamente às 15h. Acesse o dashboard para mais detalhes.
            </p>
          </div>
        `;

          const emailRes = await fetchWithTrace(
            'https://api.resend.com/emails',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${resendApiKey}`,
              },
              body: JSON.stringify({
                from: alertFromEmail(),
                to: [adminEmail],
                subject,
                html: emailHtml,
              }),
            },
            {
              requestId: ctx.requestId,
              fnName: 'activity-goal-alerts',
              operation: 'resend_email',
            }
          );

          // Log email to email_logs table
          const emailStatus = emailRes.ok ? 'sent' : 'failed';
          const errorMessage = emailRes.ok ? null : await emailRes.text();

          await supabase.from('email_logs').insert({
            function_name: 'activity-goal-alerts',
            recipient_email: adminEmail,
            subject,
            status: emailStatus,
            error_message: errorMessage,
            metadata: {
              salespeople_count: alertList.length,
              salespeople: alertList.map(a => ({ name: a.name, progress: a.progress })),
            },
          });

          if (emailRes.ok) {
            log('info', 'alert_email_sent', { to: maskEmail(adminEmail) });
          } else {
            log('error', 'alert_email_failed', { to: maskEmail(adminEmail) });
          }
        } else {
          log('info', 'no_admin_email_configured');
        }
      } else if (alertList.length > 0 && !resendApiKey) {
        log('error', 'resend_key_missing');
        await recordResendUnavailable('activity-goal-alerts', ctx.requestId, {
          below_target_count: alertList.length,
        });
      }

      return new Response(
        JSON.stringify({
          success: true,
          checked: salespeople?.length || 0,
          belowTarget: alertList.length,
          alerts: alertList.map(a => ({ name: a.name, progress: a.progress })),
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log('error', 'activity_goal_alerts_failed');
      return new Response(JSON.stringify({ error: errorMessage }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }
  })
);
