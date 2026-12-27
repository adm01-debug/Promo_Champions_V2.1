import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { Resend } from 'npm:resend@2';
import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { errorEnvelope, jsonResponse } from '../_shared/http-envelope.ts';
import { alertFromEmail } from '../_shared/alert-escalation.ts';
import { maskEmail } from '../_shared/pii.ts';
import { getUserClient, UnauthorizedError } from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { recordResendUnavailable } from '../_shared/resend-unavailable-alert.ts';

interface LeadSLAViolation {
  id: string;
  client_name: string;
  product_name: string;
  amount: number;
  hours_since_contact: number;
  salesperson_name: string;
  salesperson_email: string | null;
}

Deno.serve(
  withRequestId('check-lead-sla', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    ctx.log('info', 'sla_check_started');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseKey);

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
          return errorEnvelope('FORBIDDEN', 'forbidden', { requestId: ctx.requestId });
        }
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return errorEnvelope('UNAUTHORIZED', 'unauthorized', {
          requestId: ctx.requestId,
        });
      }
      ctx.log('error', 'authorization_failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      return errorEnvelope('INTERNAL_ERROR', 'authorization_unavailable', {
        status: 503,
        requestId: ctx.requestId,
      });
    }

    // SLA configurável via public.app_config ('sla.lead_critical_hours');
    // o body segue podendo sobrescrever explicitamente.
    let criticalHours: number | null = null;
    let notifyEmail = '';
    try {
      const body = await req.json();
      criticalHours = typeof body.criticalHours === 'number' ? body.criticalHours : null;
      notifyEmail = body.notifyEmail || '';
    } catch {
      // Use defaults if no body
    }

    if (criticalHours === null) {
      const { data: cfg } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'sla.lead_critical_hours')
        .maybeSingle();
      const raw = cfg?.value as unknown;
      criticalHours = (typeof raw === 'number' ? raw : Number(raw)) || 8;
    }

    const { data: leads, error: leadsError } = await supabase
      .from('sales')
      .select(
        `
      id, client_name, product_name, amount, status, created_at, salesperson_id,
      salespeople:salespeople!sales_salesperson_id_fkey ( id, name, email )
    `
      )
      .eq('eh_teste', false)
      .not('status', 'in', '(completed,won,closed,lost,cancelled)')
      .limit(10000);

    if (leadsError) {
      ctx.log('error', 'fetch_leads_failed', { error: leadsError.message });
      return errorEnvelope('INTERNAL_ERROR', leadsError.message, {
        requestId: ctx.requestId,
      });
    }

    const { data: activities, error: actError } = await supabase
      .from('activities')
      .select('sale_id, created_at')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(50000);

    if (actError) {
      ctx.log('error', 'fetch_activities_failed', { error: actError.message });
      return errorEnvelope('INTERNAL_ERROR', actError.message, {
        requestId: ctx.requestId,
      });
    }

    const latestActivityMap = new Map<string, string>();
    for (const act of activities || []) {
      if (act.sale_id && !latestActivityMap.has(act.sale_id)) {
        latestActivityMap.set(act.sale_id, act.created_at);
      }
    }

    const now = new Date();
    const violations: LeadSLAViolation[] = [];

    for (const lead of leads || []) {
      const lastActivityAt = latestActivityMap.get(lead.id);
      const referenceTime = lastActivityAt || lead.created_at;
      const hoursSinceContact = Math.floor(
        (now.getTime() - new Date(referenceTime).getTime()) / (1000 * 60 * 60)
      );

      if (hoursSinceContact >= criticalHours) {
        const salesperson = Array.isArray(lead.salespeople)
          ? lead.salespeople[0]
          : lead.salespeople;
        violations.push({
          id: lead.id,
          client_name: lead.client_name,
          product_name: lead.product_name,
          amount: Number(lead.amount),
          hours_since_contact: hoursSinceContact,
          salesperson_name: salesperson?.name || 'Não atribuído',
          salesperson_email: salesperson?.email || null,
        });
      }
    }

    ctx.log('info', 'violations_detected', { count: violations.length });

    if (violations.length > 0 && resendApiKey && notifyEmail) {
      const resend = new Resend(resendApiKey);
      const totalValue = violations.reduce((sum, v) => sum + v.amount, 0);
      const formattedValue = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(totalValue);

      const leadsHtml = violations
        .map(
          v => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${v.client_name}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${v.product_name}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${v.hours_since_contact}h</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${v.salesperson_name}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">R$ ${v.amount.toLocaleString('pt-BR')}</td>
        </tr>`
        )
        .join('');

      const subject = `⚠️ ${violations.length} leads aguardando contato há +${criticalHours}h`;
      const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">⚠️ Alerta de SLA - Leads sem Contato</h2>
        <p style="color: #666;">Existem <strong>${violations.length} leads</strong> aguardando contato há mais de ${criticalHours} horas.</p>
        <p style="color: #666;">Valor total em risco: <strong style="color: #dc2626;">${formattedValue}</strong></p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead><tr style="background: #f3f4f6;">
            <th style="padding: 10px; text-align: left;">Cliente</th>
            <th style="padding: 10px; text-align: left;">Produto</th>
            <th style="padding: 10px; text-align: left;">Horas</th>
            <th style="padding: 10px; text-align: left;">Vendedor</th>
            <th style="padding: 10px; text-align: left;">Valor</th>
          </tr></thead>
          <tbody>${leadsHtml}</tbody>
        </table>
        <p style="margin-top: 20px; color: #666; font-size: 12px;">Request ID: ${ctx.requestId}</p>
      </div>`;

      let emailStatus = 'sent';
      let errorMessage: string | null = null;

      try {
        await resend.emails.send({
          from: alertFromEmail(),
          to: [notifyEmail],
          subject,
          html: emailHtml,
        });
        ctx.log('info', 'email_sent', { to: maskEmail(notifyEmail) });
      } catch (emailError: unknown) {
        emailStatus = 'failed';
        errorMessage =
          emailError instanceof Error ? emailError.message : 'Unknown email error';
        ctx.log('error', 'email_send_failed', { error: errorMessage });
      }

      await supabase.from('email_logs').insert({
        function_name: 'check-lead-sla',
        recipient_email: notifyEmail,
        subject,
        status: emailStatus,
        error_message: errorMessage,
        metadata: {
          violations_count: violations.length,
          total_value: totalValue,
          critical_hours: criticalHours,
          request_id: ctx.requestId,
        },
      });
    } else if (violations.length > 0 && !resendApiKey) {
      ctx.log('error', 'resend_key_missing');
      await recordResendUnavailable('check-lead-sla', ctx.requestId, {
        violations_count: violations.length,
      });
    }

    return jsonResponse(
      {
        violations: violations.length,
        leads: violations,
      },
      { requestId: ctx.requestId }
    );
  })
);
