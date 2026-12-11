import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { Resend } from "npm:resend@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { alertFromEmail } from "../_shared/alert-escalation.ts";
import { maskEmail } from "../_shared/pii.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { recordResendUnavailable } from "../_shared/resend-unavailable-alert.ts";

interface PasswordResetRequest {
  email: string;
  requestId: string;
}

Deno.serve(withRequestId("send-password-reset", async (req: Request, ctx): Promise<Response> => {
  const log = ctx.log;
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...cors },
    });

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    // 401 para token ausente/inválido — detalhe vai só para o log; o corpo
    // externo permanece genérico.
    let authCtx;
    try {
      authCtx = await getUserClient(req);
    } catch (authError) {
      if (authError instanceof UnauthorizedError) {
        console.info(`send-password-reset: auth falhou (${authError.message})`);
        return json(401, { error: "unauthorized" });
      }
      throw authError;
    }

    // ~20 req/min por admin: cada chamada gera link de recovery e dispara
    // e-mail, então o limite segue a identidade autenticada, não o IP.
    const rl = enforceRateLimit(req, {
      name: "send-password-reset",
      limit: 20,
      windowSeconds: 60,
      key: authCtx.userId,
    });
    if (rl) return rl;

    // 403 para não-admin — RBAC via has_role (SECURITY DEFINER).
    const { data: isAdmin, error: roleError } = await authCtx.client.rpc("has_role" as never, {
      _user_id: authCtx.userId,
      _role: "admin",
    } as never);
    if (roleError) throw roleError;
    if (!isAdmin) {
      return json(403, { error: "forbidden" });
    }

    // service_role só depois de autenticar + autorizar: generateLink e a
    // leitura/escrita em password_reset_requests exigem bypass de RLS.
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    // Origem real do app para o redirect pós-reset: APP_URL (env) com fallback
    // para o domínio Vercel de produção (mesmo do DEFAULT_ALLOWED_ORIGINS em
    // _shared/cors.ts). Antes derivava `<ref>.lovable.app` do SUPABASE_URL —
    // domínio inexistente, o link de recovery nunca concluía.
    const appUrl = (Deno.env.get("APP_URL") ?? "https://promo-champions-v2-1.vercel.app")
      .replace(/\/+$/, "");
    const supabaseAdmin = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { email, requestId }: PasswordResetRequest = await req.json();

    if (!email || !requestId) {
      return json(400, { error: "invalid_request" });
    }

    log('info', 'password_reset_processing', { to: maskEmail(email) });

    // Verify the request exists, is approved, não expirou e pertence ao
    // e-mail informado — sem esse vínculo um requestId aprovado mandava link
    // de recovery para qualquer e-mail.
    const { data: resetRequest, error: requestError } = await supabaseAdmin
      .from("password_reset_requests")
      .select("id, user_email, expires_at")
      .eq("id", requestId)
      .eq("status", "approved")
      .single();

    if (requestError || !resetRequest) {
      return json(400, { error: "invalid_request" });
    }

    if (
      typeof resetRequest.user_email !== "string" ||
      resetRequest.user_email.toLowerCase() !== email.toLowerCase()
    ) {
      return json(400, { error: "invalid_request" });
    }

    if (
      resetRequest.expires_at &&
      new Date(resetRequest.expires_at).getTime() < Date.now()
    ) {
      await supabaseAdmin
        .from("password_reset_requests")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", requestId);
      return json(400, { error: "invalid_request" });
    }

    // Generate password reset link using Supabase Auth Admin API
    const { data: resetData, error: resetError } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: resetRequest.user_email,
      options: {
        redirectTo: `${appUrl}/reset-password`,
      },
    });

    if (resetError) {
      log('error', 'reset_link_generation_failed');
      throw new Error(`Failed to generate reset link: ${resetError.message}`);
    }

    const resetLink = resetData.properties?.action_link;
    log('info', 'reset_link_generated');

    // Send email with Resend if configured
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);

      const { error: emailError } = await resend.emails.send({
        from: alertFromEmail(),
        to: [resetRequest.user_email],
        subject: "Redefinição de Senha Aprovada",
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f4f5; margin: 0; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); padding: 32px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Redefinição de Senha</h1>
              </div>
              <div style="padding: 32px;">
                <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  Olá,
                </p>
                <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  Sua solicitação de redefinição de senha foi <strong>aprovada</strong> por um administrador. 
                  Clique no botão abaixo para definir uma nova senha:
                </p>
                <div style="text-align: center; margin: 32px 0;">
                  <a href="${resetLink}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                    Redefinir Senha
                  </a>
                </div>
                <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
                  Se o botão não funcionar, copie e cole o link abaixo no seu navegador:
                </p>
                <p style="color: #3b82f6; font-size: 12px; word-break: break-all; background-color: #f3f4f6; padding: 12px; border-radius: 6px;">
                  ${resetLink}
                </p>
                <div style="border-top: 1px solid #e5e7eb; margin-top: 32px; padding-top: 24px;">
                  <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    Este link expira em 1 hora. Se você não solicitou esta redefinição, ignore este email.
                  </p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `,
      });

      if (emailError) {
        log('error', 'reset_email_send_failed', { to: maskEmail(email) });
        throw new Error(`Failed to send email: ${emailError.message}`);
      }

      log('info', 'reset_email_sent', { to: maskEmail(email) });
    } else {
      log('warn', 'resend_not_configured_email_skipped');
      await recordResendUnavailable('send-password-reset', ctx.requestId);
    }

    // Update request status to completed
    await supabaseAdmin
      .from("password_reset_requests")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", requestId);

    return json(200, { success: true, message: "Password reset email sent" });
  } catch (error: unknown) {
    console.error('send-password-reset error:', error);
    log('error', 'send_password_reset_failed');
    // Corpo externo genérico — detalhe do erro fica apenas no log.
    return json(500, { error: "internal_error" });
  }
}));
