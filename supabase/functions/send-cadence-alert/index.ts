// Alerta push/e-mail da regra de desfecho de cadência, para o vendedor responsável.
// Autorização: JWT do chamador; a tarefa precisa estar visível para ele pela RLS
// (vendedor da inscrição, admin ou gestor). O corpo só aceita `task_id`.

import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { errorEnvelope, jsonResponse } from "../_shared/http-envelope.ts";
import {
  type AuthenticatedContext,
  getServiceClient,
  getServiceRoleKey,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { fetchWithTrace } from "../_shared/fetch-with-timeout.ts";
import { sendTransactionalEmail } from "../_shared/transactional-email-sender.ts";
import { enviarAlerta, type StatusCanal } from "./alerta.ts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(withRequestId("send-cadence-alert", async (req, ctx) => {
  const extraHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: extraHeaders });
  }
  const erro = { requestId: ctx.requestId };
  if (req.method !== "POST") {
    return errorEnvelope("BAD_REQUEST", "Método não permitido", {
      ...erro,
      status: 405,
    });
  }

  let auth: AuthenticatedContext;
  try {
    auth = await getUserClient(req);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", "Sessão inválida ou expirada", erro);
    }
    ctx.log("error", "user_authentication_unavailable");
    return errorEnvelope("INTERNAL_ERROR", "Autenticação indisponível", erro);
  }

  const corpo = await req.json().catch(() => null) as
    | { task_id?: unknown }
    | null;
  const taskId = corpo?.task_id;
  if (typeof taskId !== "string" || !UUID_RE.test(taskId)) {
    return errorEnvelope("BAD_REQUEST", "task_id é obrigatório (uuid)", erro);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const reason =
      "alerta de cadencia: push, email e notificacao para o vendedor";
    const resultado = await enviarAlerta({
      usuario: auth.client,
      servico: getServiceClient(reason),
      enviarPush: async (userId, titulo, texto, tag): Promise<StatusCanal> => {
        try {
          const res = await fetchWithTrace(
            `${supabaseUrl}/functions/v1/send-push-notification`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${getServiceRoleKey(reason)}`,
              },
              body: JSON.stringify({
                user_ids: [userId],
                title: titulo,
                body: texto.slice(0, 500),
                tag,
                url: "/cadencias",
                data: { category: "sales" },
              }),
            },
            {
              requestId: ctx.requestId,
              fnName: "send-cadence-alert",
              operation: "send_push",
            },
          );
          const push = await res.json().catch(() => null) as
            | { sent?: number; failed?: number; suppressed?: unknown[] }
            | null;
          if (!res.ok || !push) return "falhou";
          if (push.suppressed?.length) return "suprimido";
          if (push.sent) return "enviado";
          return push.failed ? "falhou" : "sem_inscricao";
        } catch {
          return "falhou";
        }
      },
      enviarEmail: async (para, assunto, html): Promise<StatusCanal> => {
        // purpose padrão (outreach): respeita quem pediu descadastro.
        const { error } = await sendTransactionalEmail({
          supabaseUrl,
          serviceRoleKey: getServiceRoleKey(reason),
          to: para,
          subject: assunto,
          html,
        });
        if (error) {
          ctx.log("warn", "cadence_alert_email_failed", {
            error: error.message,
          });
        }
        return error ? "falhou" : "enviado";
      },
    }, taskId);

    if (!resultado) {
      return errorEnvelope("NOT_FOUND", "Tarefa não encontrada", erro);
    }
    return jsonResponse(resultado, { requestId: ctx.requestId, extraHeaders });
  } catch (error) {
    ctx.log("error", "cadence_alert_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return errorEnvelope(
      "INTERNAL_ERROR",
      "Não foi possível enviar o alerta",
      erro,
    );
  }
}));
