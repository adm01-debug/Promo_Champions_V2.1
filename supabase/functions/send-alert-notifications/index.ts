import { Resend } from 'npm:resend@2';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.49.4';
import { differenceInDays } from 'npm:date-fns@3';
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId, type RequestIdContext } from '../_shared/request-id.ts';
import {
  EntradaSendAlertNotifications,
  lerEntradaInterna,
} from '../_shared/entrada-interna.ts';
import { validationErrorEnvelope } from '../_shared/http-envelope.ts';
import { chunkedIn } from '../_shared/chunked-in.ts';
import { alertFromEmail } from '../_shared/alert-escalation.ts';
import { toBusinessMonthStart } from '../_shared/business-date.ts';
import { maskEmail } from '../_shared/pii.ts';
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { OPEN_SALE_STATUSES, WON_SALE_STATUSES } from '../_shared/sale-statuses.ts';
import { recordResendUnavailable } from '../_shared/resend-unavailable-alert.ts';
import { errorEnvelope, type ErrorCode } from '../_shared/http-envelope.ts';
import { podeEnviarAlertas } from './janela-de-envio.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

interface Alert {
  type: string;
  severity: string;
  title: string;
  description: string;
  amount?: number;
}

interface NotificationPreference {
  id: string;
  email: string;
  is_active: boolean;
  frequency: string;
  notify_stagnant_deals: boolean;
  notify_inactive_clients: boolean;
  notify_at_risk_goals: boolean;
  stagnant_threshold_days: number;
  inactive_threshold_days: number;
  preferred_time: string;
}

const buildEmailHtml = (alerts: Alert[]) => {
  const alertsHtml = alerts
    .map(
      alert => `
      <div style="background: #1a1a2e; border-left: 4px solid #ef4444; padding: 16px; margin-bottom: 12px; border-radius: 8px;">
        <h3 style="color: #f97316; margin: 0 0 8px 0;">${alert.title}</h3>
        <p style="color: #e2e8f0; margin: 0;">${alert.description}</p>
        ${alert.amount ? `<p style="color: #94a3b8; margin: 8px 0 0 0;">Valor: R$ ${alert.amount.toLocaleString('pt-BR')}</p>` : ''}
      </div>
    `
    )
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Alertas Críticos - Sistema de Vendas</title>
      </head>
      <body style="background: #0f0f23; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 32px;">
        <div style="max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f97316, #ec4899); padding: 24px; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🚨 Alertas Críticos</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">${alerts.length} alerta(s) requerem atenção imediata</p>
          </div>
          <div style="background: #16162a; padding: 24px; border-radius: 0 0 12px 12px;">
            ${alertsHtml}
            <p style="color: #64748b; font-size: 12px; margin-top: 24px; text-align: center;">
              Enviado automaticamente pelo Sistema de Vendas • ${new Date().toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
};

const generateAlerts = async (
  supabase: SupabaseClient,
  pref: NotificationPreference
): Promise<Alert[]> => {
  const alerts: Alert[] = [];
  const now = new Date();

  // Check for stagnant deals
  if (pref.notify_stagnant_deals) {
    const { data: pendingDeals } = await supabase
      .from('sales')
      .select('updated_at, client_name, product_name, amount')
      .in('status', [...OPEN_SALE_STATUSES])
      .eq('eh_teste', false)
      .limit(500);

    pendingDeals?.forEach(
      (deal: {
        updated_at: string;
        client_name: string;
        product_name: string;
        amount: number | string;
      }) => {
        const updatedAt = new Date(deal.updated_at);
        const daysSinceUpdate = differenceInDays(now, updatedAt);

        if (daysSinceUpdate >= pref.stagnant_threshold_days) {
          alerts.push({
            type: 'stagnant_deal',
            severity: 'critical',
            title: '🚨 Deal Crítico Parado',
            description: `${deal.client_name} - ${deal.product_name} (${daysSinceUpdate} dias sem atualização)`,
            amount: Number(deal.amount),
          });
        }
      }
    );
  }

  // Check for inactive clients
  if (pref.notify_inactive_clients) {
    const { data: allSales } = await supabase
      .from('sales')
      .select('client_name, created_at')
      .in('status', [...WON_SALE_STATUSES])
      .eq('eh_teste', false)
      .order('created_at', { ascending: false })
      .limit(2000);

    const clientLastSale: Record<string, Date> = {};
    allSales?.forEach((sale: { client_name: string; created_at: string }) => {
      if (!clientLastSale[sale.client_name]) {
        clientLastSale[sale.client_name] = new Date(sale.created_at);
      }
    });

    Object.entries(clientLastSale).forEach(([clientName, lastSaleDate]) => {
      const daysSinceLastSale = differenceInDays(now, lastSaleDate);
      if (daysSinceLastSale >= pref.inactive_threshold_days) {
        alerts.push({
          type: 'inactive_client',
          severity: 'critical',
          title: '⚠️ Cliente Inativo Crítico',
          description: `${clientName} - última compra há ${daysSinceLastSale} dias`,
        });
      }
    });
  }

  // Check for at-risk goals
  if (pref.notify_at_risk_goals) {
    const { data: salespeople } = await supabase
      .from('salespeople')
      .select('id, name')
      .eq('is_active', true)
      .eq('eh_teste', false)
      .limit(500);

    const currentMonth = toBusinessMonthStart();
    const { data: goals } = await supabase
      .from('sales_goals')
      .select('salesperson_id, goal_amount')
      .eq('month', currentMonth)
      .limit(500);

    const dayOfMonth = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const expectedProgress = (dayOfMonth / daysInMonth) * 100;

    // Batch-load all completed sales for the month once (avoids N+1 per salesperson)
    const spIds = (salespeople ?? []).map((p: { id: string }) => p.id);
    const monthSales = spIds.length
      ? await chunkedIn<{ salesperson_id: string; amount: number }>(
          spIds,
          chunk =>
            supabase
              .from('sales')
              .select('salesperson_id, amount')
              .in('salesperson_id', chunk)
              .in('status', [...WON_SALE_STATUSES])
              .eq('eh_teste', false)
              .gte('created_at', currentMonth)
              .limit(50000),
          { parallel: true, label: 'send-alert-notifications.month-sales' }
        )
      : [];

    const salesByPerson = new Map<string, number>();
    for (const s of monthSales) {
      const prev = salesByPerson.get(s.salesperson_id) ?? 0;
      salesByPerson.set(s.salesperson_id, prev + Number(s.amount));
    }

    // Build goals Map for O(1) per-person lookup instead of O(N) .find()
    const goalsMap = new Map<string, number>();
    for (const g of goals ?? []) {
      goalsMap.set(
        (g as { salesperson_id: string; goal_amount: number | string }).salesperson_id,
        Number(
          (g as { salesperson_id: string; goal_amount: number | string }).goal_amount
        )
      );
    }

    for (const person of salespeople || []) {
      const goalAmount = goalsMap.get(person.id);
      if (goalAmount === undefined) continue;

      const totalSales = salesByPerson.get(person.id) ?? 0;
      const actualProgress = (totalSales / goalAmount) * 100;

      if (actualProgress < expectedProgress - 40) {
        alerts.push({
          type: 'at_risk_goal',
          severity: 'critical',
          title: '📉 Meta em Risco Crítico',
          description: `${person.name} - ${actualProgress.toFixed(0)}% vs ${expectedProgress.toFixed(0)}% esperado`,
        });
      }
    }
  }

  return alerts;
};

const logEmailToDatabase = async (
  supabase: SupabaseClient,
  email: string,
  subject: string,
  status: 'sent' | 'failed',
  alertsCount: number,
  alerts: Alert[],
  errorMessage?: string,
  preferenceId?: string
) => {
  try {
    const { error } = await supabase.from('email_logs').insert({
      function_name: 'send-alert-notifications',
      recipient_email: email,
      subject,
      status,
      error_message: errorMessage || null,
      metadata: {
        // Só o envio do cron leva a preferência: o teste manual fica fora do
        // controle de frequência.
        preference_id: preferenceId,
        alerts_count: alertsCount,
        alert_types: alerts.map(a => a.type),
        alerts_summary: alerts.map(a => ({
          type: a.type,
          title: a.title,
          amount: a.amount,
        })),
      },
    });
    if (error) throw error;
  } catch (logError) {
    console.error('Failed to log email to database:', logError);
  }
};

const buscarUltimoEnvio = async (
  supabase: SupabaseClient,
  pref: NotificationPreference
): Promise<string | null> => {
  const { data, error } = await supabase
    .from('email_logs')
    .select('created_at')
    .eq('function_name', 'send-alert-notifications')
    .eq('recipient_email', pref.email)
    .eq('status', 'sent')
    .eq('metadata->>preference_id', pref.id)
    .order('created_at', { ascending: false })
    .limit(1);
  // Sem o histórico não há como respeitar a frequência: melhor não enviar.
  if (error) throw new Error(`Failed to read email_logs: ${error.message}`);
  return (data?.[0] as { created_at: string } | undefined)?.created_at ?? null;
};

const handler = async (req: Request, ctx: RequestIdContext): Promise<Response> => {
  const log = ctx.log;

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  const erro = (code: ErrorCode, message: string, status?: number, details?: unknown) =>
    errorEnvelope(code, message, { requestId: ctx.requestId, status, details });

  if (!RESEND_API_KEY) {
    log('error', 'resend_key_missing');
    await recordResendUnavailable('send-alert-notifications', ctx.requestId);
    // Ausencia do secret e falha permanente de configuracao: o 503 com o motivo
    // permite ao reconciler marcar como non_retryable em vez de re-enfileirar 3x.
    return errorEnvelope('INTERNAL_ERROR', 'RESEND_API_KEY not configured', {
      status: 503,
      requestId: ctx.requestId,
      details: {
        hint: 'Adicione o secret RESEND_API_KEY para habilitar o envio de e-mails.',
      },
    });
  }

  const resend = new Resend(RESEND_API_KEY);

  try {
    // Bypass de RLS necessário: alertas cobrem sales/metas de toda a equipe.
    const supabase = getServiceClient(
      'alertas agregam vendas e metas de toda a equipe para envio de email'
    );

    // Autoriza job interno (service_role ou X-Cron-Secret do pg_cron) ou,
    // no disparo manual pelo app, usuário com papel admin/manager.
    let authorizedByCron = false;
    try {
      authorizedByCron = await isAuthorizedCronRequest(req, async () => {
        const { data, error } = await supabase
          .from('_internal_secrets')
          .select('value')
          .eq('key', 'coaching_cron_secret')
          .maybeSingle();
        if (error) throw error;
        return (data as { value?: string | null } | null)?.value;
      });
    } catch (error) {
      console.error('send-alert-notifications cron authorization unavailable:', error);
      return erro('INTERNAL_ERROR', 'authorization_unavailable', 503);
    }

    if (!authorizedByCron) {
      let caller;
      try {
        caller = await getUserClient(req);
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return erro('UNAUTHORIZED', 'unauthorized');
        }
        console.error('send-alert-notifications auth client failed:', error);
        return erro('INTERNAL_ERROR', 'authorization_unavailable', 503);
      }
      const { data: isPrivileged, error: roleError } = await caller.client.rpc(
        'is_admin_or_manager' as never,
        { _user_id: caller.userId } as never
      );
      if (roleError) {
        console.error('send-alert-notifications role check failed:', roleError);
        return erro('INTERNAL_ERROR', 'authorization_unavailable', 503);
      }
      if (!isPrivileged) return erro('FORBIDDEN', 'forbidden');
    }

    let recipientEmail: string | null = null;
    let isCronJob = false;

    // Corpo vazio = disparo do cron; corpo presente e malformado agora é
    // recusado em 422 em vez de cair no fluxo agregado em silêncio.
    const entrada = await lerEntradaInterna(req, EntradaSendAlertNotifications, {
      requestId: ctx.requestId,
      corsHeaders: getCorsHeaders(req),
    });
    if (!entrada.ok) return entrada.resposta;
    recipientEmail = entrada.dados.recipientEmail ?? null;
    if (!recipientEmail) isCronJob = true;
    // O dispatcher envia {"scheduled_at": ...} — chamada autenticada pelo
    // segredo cron sem recipientEmail é o fluxo agregado, não o manual.
    if (authorizedByCron && !recipientEmail) isCronJob = true;

    const results: {
      email: string;
      alertsSent: number;
      success: boolean;
      error?: string;
    }[] = [];

    if (isCronJob) {
      // Fetch all active notification preferences
      const { data: preferences, error: prefError } = await supabase
        .from('notification_preferences')
        .select(
          'id, email, is_active, frequency, notify_stagnant_deals, notify_inactive_clients, notify_at_risk_goals, stagnant_threshold_days, inactive_threshold_days, preferred_time'
        )
        .eq('is_active', true)
        .limit(200);

      if (prefError) {
        throw new Error(`Failed to fetch preferences: ${prefError.message}`);
      }

      if (!preferences || preferences.length === 0) {
        log('info', 'no_active_preferences');
        return new Response(
          JSON.stringify({
            message: 'No active notification preferences',
            emailsSent: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', ...getCorsHeaders(req) } }
        );
      }

      log('info', 'processing_preferences', { count: preferences.length });

      for (const pref of preferences as NotificationPreference[]) {
        try {
          const podeEnviar = podeEnviarAlertas({
            frequencia: pref.frequency,
            horarioPreferido: pref.preferred_time,
            ultimoEnvio: await buscarUltimoEnvio(supabase, pref),
            agora: new Date(),
          });
          if (!podeEnviar) {
            results.push({ email: pref.email, alertsSent: 0, success: true });
            continue;
          }

          const alerts = await generateAlerts(supabase, pref);

          if (alerts.length === 0) {
            results.push({ email: pref.email, alertsSent: 0, success: true });
            continue;
          }

          const subject = `🚨 ${alerts.length} Alerta(s) Crítico(s) - Ação Necessária`;
          const emailHtml = buildEmailHtml(alerts);

          try {
            const emailResponse = await resend.emails.send({
              from: alertFromEmail(),
              to: [pref.email],
              subject,
              html: emailHtml,
            });
            // O SDK do Resend não lança: a recusa vem em `error`.
            if (emailResponse.error) throw new Error(emailResponse.error.message);

            log('info', 'alert_email_sent', {
              to: maskEmail(pref.email),
              resend_id: emailResponse.data?.id ?? null,
            });
            await logEmailToDatabase(
              supabase,
              pref.email,
              subject,
              'sent',
              alerts.length,
              alerts,
              undefined,
              pref.id
            );
            results.push({ email: pref.email, alertsSent: alerts.length, success: true });
          } catch (emailError: unknown) {
            log('error', 'alert_email_send_failed', { to: maskEmail(pref.email) });
            const emailErrorMessage =
              emailError instanceof Error ? emailError.message : String(emailError);
            await logEmailToDatabase(
              supabase,
              pref.email,
              subject,
              'failed',
              alerts.length,
              alerts,
              emailErrorMessage,
              pref.id
            );
            results.push({
              email: pref.email,
              alertsSent: 0,
              success: false,
              error: emailErrorMessage,
            });
          }
        } catch (error: unknown) {
          log('error', 'preference_processing_failed', { to: maskEmail(pref.email) });
          const errorMessage = error instanceof Error ? error.message : String(error);
          results.push({
            email: pref.email,
            alertsSent: 0,
            success: false,
            error: errorMessage,
          });
        }
      }

      const totalSent = results.filter(r => r.success && r.alertsSent > 0).length;
      return new Response(
        JSON.stringify({
          message: `CRON job completed. Sent to ${totalSent}/${preferences.length} recipients`,
          results,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...getCorsHeaders(req) } }
      );
    } else {
      // Manual trigger with specific email
      // Antes: throw -> 500. Agora recusa apontando o campo.
      if (!recipientEmail) {
        return validationErrorEnvelope(
          [
            {
              field: 'recipientEmail',
              message: 'Obrigatório no disparo manual',
              code: 'required',
            },
          ],
          { requestId: ctx.requestId, extraHeaders: getCorsHeaders(req) }
        );
      }

      // Use default thresholds for manual trigger
      const defaultPref: NotificationPreference = {
        id: 'manual',
        email: recipientEmail,
        is_active: true,
        frequency: 'daily',
        notify_stagnant_deals: true,
        notify_inactive_clients: true,
        notify_at_risk_goals: true,
        stagnant_threshold_days: 14,
        inactive_threshold_days: 60,
        preferred_time: '08:00',
      };

      const alerts = await generateAlerts(supabase, defaultPref);

      if (alerts.length === 0) {
        log('info', 'no_critical_alerts');
        return new Response(
          JSON.stringify({ message: 'No critical alerts found', alertsSent: 0 }),
          { status: 200, headers: { 'Content-Type': 'application/json', ...getCorsHeaders(req) } }
        );
      }

      const subject = `🚨 ${alerts.length} Alerta(s) Crítico(s) - Ação Necessária`;
      const emailHtml = buildEmailHtml(alerts);

      try {
        const emailResponse = await resend.emails.send({
          from: alertFromEmail(),
          to: [recipientEmail],
          subject,
          html: emailHtml,
        });
        if (emailResponse.error) throw new Error(emailResponse.error.message);

        log('info', 'alert_email_sent', {
          to: maskEmail(recipientEmail),
          resend_id: emailResponse.data?.id ?? null,
        });
        await logEmailToDatabase(
          supabase,
          recipientEmail,
          subject,
          'sent',
          alerts.length,
          alerts
        );

        return new Response(
          JSON.stringify({
            message: 'Critical alerts sent successfully',
            alertsSent: alerts.length,
            emailResponse,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', ...getCorsHeaders(req) } }
        );
      } catch (emailError: unknown) {
        log('error', 'alert_email_send_failed', { to: maskEmail(recipientEmail) });
        const emailErrorMessage =
          emailError instanceof Error ? emailError.message : String(emailError);
        await logEmailToDatabase(
          supabase,
          recipientEmail,
          subject,
          'failed',
          alerts.length,
          alerts,
          emailErrorMessage
        );

        return erro('UPSTREAM_ERROR', 'Falha ao enviar o e-mail', 502, emailErrorMessage);
      }
    }
  } catch (error: unknown) {
    log('error', 'send_alert_notifications_failed');
    const errorMessage = error instanceof Error ? error.message : String(error);
    return erro('INTERNAL_ERROR', errorMessage);
  }
};

Deno.serve(withRequestId('send-alert-notifications', handler));
