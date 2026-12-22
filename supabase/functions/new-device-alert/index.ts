import { withRequestId } from "../_shared/request-id.ts";
import { isInternalServiceRequest } from "../_shared/internal-service-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { Resend } from "npm:resend@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { fetchWithTrace } from "../_shared/fetch-with-timeout.ts";
import { escapeHtml } from "../_shared/html-escape.ts";
import { alertFromEmail } from "../_shared/alert-escalation.ts";
import { maskEmail } from "../_shared/pii.ts";
import { recordResendUnavailable } from "../_shared/resend-unavailable-alert.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

// Ausencia do secret e falha permanente de configuracao: 503 nomeando a causa
// em vez de 500 generico (WORKER_ERROR) no import do modulo.
const RESEND_MISSING_BODY = JSON.stringify({
  error: "RESEND_API_KEY not configured",
  hint: "Adicione o secret RESEND_API_KEY para habilitar o envio de e-mails.",
});

interface NewDeviceAlertRequest {
  user_id: string;
  user_email: string;
  device_fingerprint: string;
  browser: string;
  os: string;
  ip_address: string;
  location?: string;
}

const generateEmailHTML = (data: NewDeviceAlertRequest) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .alert-box { background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .device-info { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .device-info table { width: 100%; border-collapse: collapse; }
    .device-info td { padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    .device-info td:first-child { color: #6b7280; width: 40%; }
    .device-info td:last-child { font-weight: 500; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 5px 10px 0; }
    .button.danger { background: #ef4444; }
    .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; border-top: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Novo Dispositivo Detectado</h1>
    </div>
    <div class="content">
      <div class="alert-box">
        <strong>Alerta de Segurança</strong>
        <p style="margin: 10px 0 0 0;">Um novo login foi detectado em sua conta a partir de um dispositivo ou localização desconhecida.</p>
      </div>
      
      <h3>Detalhes do Acesso:</h3>
      <div class="device-info">
        <table>
          <tr>
            <td>📱 Navegador</td>
            <td>${escapeHtml(data.browser)}</td>
          </tr>
          <tr>
            <td>💻 Sistema</td>
            <td>${escapeHtml(data.os)}</td>
          </tr>
          <tr>
            <td>🌐 Endereço IP</td>
            <td>${escapeHtml(data.ip_address)}</td>
          </tr>
          <tr>
            <td>📍 Localização</td>
            <td>${escapeHtml(data.location) || 'Não disponível'}</td>
          </tr>
          <tr>
            <td>🕐 Data/Hora</td>
            <td>${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td>
          </tr>
        </table>
      </div>
      
      <p><strong>Foi você?</strong></p>
      <p>Se você reconhece este acesso, pode ignorar este email. O dispositivo será adicionado à sua lista de dispositivos confiáveis.</p>
      <p>Se <strong>NÃO foi você</strong>, recomendamos:</p>
      <ul>
        <li>Alterar sua senha imediatamente</li>
        <li>Encerrar todas as sessões ativas</li>
        <li>Ativar autenticação de dois fatores (2FA)</li>
      </ul>
    </div>
    <div class="footer">
      <p>Este é um email automático de segurança do PROMO CHAMPIONS.</p>
      <p>Se você não reconhece esta atividade, entre em contato conosco imediatamente.</p>
    </div>
  </div>
</body>
</html>
`;

const handler = withRequestId('new-device-alert', async (req, ctx): Promise<Response> => {
  const log = ctx.log;
  log('info', 'new_device_alert_called');

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  // Gate: apenas servicos internos (service_role) podem chamar esta funcao.
  // O chamador legitimo e um hook de auth do Supabase ou um cron interno.
  if (!isInternalServiceRequest(req)) {
    log('warn', 'new_device_alert_unauthorized');
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...getCorsHeaders(req) },
    });
  }

  if (!RESEND_API_KEY) {
    log('error', 'resend_key_missing');
    await recordResendUnavailable('new-device-alert', ctx.requestId);
    return new Response(RESEND_MISSING_BODY, {
      status: 503,
      headers: { "Content-Type": "application/json", ...getCorsHeaders(req) },
    });
  }

  const resend = new Resend(RESEND_API_KEY);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const data: NewDeviceAlertRequest = await req.json();

    // Input validation
    if (!data.user_id || typeof data.user_id !== 'string') {
      return new Response(JSON.stringify({ error: 'user_id is required' }), {
        status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }
    if (!data.user_email || !data.user_email.includes('@')) {
      return new Response(JSON.stringify({ error: 'Valid user_email is required' }), {
        status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }
    if (!data.device_fingerprint) {
      return new Response(JSON.stringify({ error: 'device_fingerprint is required' }), {
        status: 400, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    // "Aparelho novo?" decidido numa operacao atomica. O upsert com
    // ignoreDuplicates se apoia na chave unica (user_id, device_fingerprint) e
    // devolve linha SOMENTE quando de fato inseriu. O SELECT-depois-INSERT que
    // havia aqui abria corrida: dois logins simultaneos do mesmo aparelho liam
    // "nao existe" antes de qualquer insert e mandavam dois e-mails.
    const { data: inseridos, error: insertDeviceError } = await supabase
      .from("known_devices")
      .upsert(
        {
          user_id: data.user_id,
          device_fingerprint: data.device_fingerprint,
          device_name: `${data.browser} em ${data.os}`,
          browser: data.browser,
          os: data.os,
          ip_address: data.ip_address,
          location: data.location,
          is_trusted: false,
        },
        { onConflict: "user_id,device_fingerprint", ignoreDuplicates: true },
      )
      .select("id");

    if (insertDeviceError) {
      // Sem saber se gravou, nao da para decidir sobre o e-mail. Avisar de um
      // aparelho que nao foi registrado repetiria o alerta a cada login.
      log('error', 'device_upsert_failed', { user_id: data.user_id });
      return new Response(
        JSON.stringify({ error: "device_upsert_failed" }),
        { status: 500, headers: { "Content-Type": "application/json", ...getCorsHeaders(req) } }
      );
    }

    // Nenhuma linha devolvida = a chave unica ja existia: aparelho conhecido.
    if (!inseridos || inseridos.length === 0) {
      await supabase
        .from("known_devices")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("user_id", data.user_id)
        .eq("device_fingerprint", data.device_fingerprint);

      log('info', 'known_device_last_seen_updated', { user_id: data.user_id });
      return new Response(
        JSON.stringify({ message: "Known device", is_new: false }),
        { status: 200, headers: { "Content-Type": "application/json", ...getCorsHeaders(req) } }
      );
    }

    // Create login alert
    const { data: alert, error: alertError } = await supabase
      .from("login_alerts")
      .insert({
        user_id: data.user_id,
        device_fingerprint: data.device_fingerprint,
        ip_address: data.ip_address,
        browser: data.browser,
        os: data.os,
        location: data.location,
        alert_type: "new_device",
        email_sent: false,
      })
      .select()
      .single();

    if (alertError) {
      log('error', 'login_alert_insert_failed', { user_id: data.user_id });
    }

    // Send email notification
    log('info', 'sending_device_alert_email', { to: maskEmail(data.user_email) });

    let emailSent = false;
    try {
      await resend.emails.send({
        from: alertFromEmail(),
        to: [data.user_email],
        subject: "⚠️ Novo dispositivo detectado em sua conta",
        html: generateEmailHTML(data),
      });
      emailSent = true;
      log('info', 'device_alert_email_sent', { to: maskEmail(data.user_email) });
    } catch (emailError: unknown) {
      // Remetente ausente (ALERT_FROM_EMAIL) ou falha do provedor: o alerta de
      // login continua registrado como nao enviado, em vez de derrubar a funcao.
      log('error', 'device_alert_email_failed', {
        to: maskEmail(data.user_email),
        error: emailError instanceof Error ? emailError.message : String(emailError),
      });
    }

    // Update alert as sent
    if (alert) {
      await supabase
        .from("login_alerts")
        .update({
          email_sent: emailSent,
          email_sent_at: emailSent ? new Date().toISOString() : null,
        })
        .eq("id", alert.id);
    }

    // Log email
    await supabase.from("email_logs").insert({
      recipient_email: data.user_email,
      subject: "Novo dispositivo detectado",
      function_name: "new-device-alert",
      status: emailSent ? "sent" : "failed",
      metadata: { device: data.browser, os: data.os, ip: data.ip_address },
    });

    // Send push notification to user
    try {
      log('info', 'sending_push_notification', { user_id: data.user_id });
      
      // Get user's push subscriptions
      const { data: subscriptions } = await supabase
        .from("push_subscriptions")
        .select("id")
        .eq("user_id", data.user_id)
        .limit(100);
      
      if (subscriptions && subscriptions.length > 0) {
        // Invoke push notification function
        const pushPayload = {
          userId: data.user_id,
          title: "🔒 Novo Dispositivo Detectado",
          body: `Login de ${data.browser} em ${data.os} (IP: ${data.ip_address})`,
          tag: "new-device-alert",
          data: {
            type: "new_device",
            category: "security",
            url: "/dashboard/seguranca",
            device: data.device_fingerprint,
          },
          requireInteraction: true,
        };
        
        // Call the send-push-notification function
        const pushResponse = await fetchWithTrace(
          `${supabaseUrl}/functions/v1/send-push-notification`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify(pushPayload),
          },
          {
            requestId: ctx.requestId,
            fnName: 'new-device-alert',
            operation: 'send_push_notification',
          }
        );

        const pushResult = await pushResponse.json();
        log('info', 'push_notification_result', { result: pushResult });
      } else {
        log('info', 'no_push_subscriptions', { user_id: data.user_id });
      }
    } catch (pushError) {
      log('error', 'push_notification_failed', {
        user_id: data.user_id,
        error: pushError instanceof Error ? pushError.message : String(pushError),
      });
      // Don't fail the request if push fails
    }

    return new Response(
      JSON.stringify({ 
        message: "New device alert sent", 
        is_new: true,
        alert_id: alert?.id 
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...getCorsHeaders(req) } }
    );

  } catch (error: unknown) {
    log('error', 'new_device_alert_failed');
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { "Content-Type": "application/json", ...getCorsHeaders(req) } }
    );
  }
});

Deno.serve(handler);
