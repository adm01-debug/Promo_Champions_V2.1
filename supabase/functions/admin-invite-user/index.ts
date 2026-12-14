// Convite de acesso: a alternativa ao autocadastro publico do Supabase Auth.
//
// A etapa 001 do plano de QA fecha "Allow new users to sign up" porque hoje
// qualquer e-mail cria conta e o trigger on_auth_user_created_role concede
// `salesperson` sem aprovacao. Desligar o cadastro sem reposicao tira da
// empresa a forma de admitir gente — esta funcao e a reposicao: um admin
// autenticado convida o e-mail, o Supabase envia o link e o mesmo trigger
// continua concedendo `salesperson`. Papel diferente e somado em user_roles
// depois da criacao (pickHighestRole no front escolhe o maior).
//
// Sem service_role configurado a funcao responde 503 e NAO cria nada.

import { getCorsHeaders } from "../_shared/cors.ts";
import {
  getUserClient,
  getServiceClient,
  requireAdmin,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { withRequestId } from "../_shared/request-id.ts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ["salesperson", "manager", "admin"] as const;
type Role = (typeof ROLES)[number];

interface InviteBody {
  email?: unknown;
  fullName?: unknown;
  role?: unknown;
}

function json(
  req: Request,
  status: number,
  payload: Record<string, unknown>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
  });
}

Deno.serve(withRequestId("admin-invite-user", async (req, _ctx) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }
  if (req.method !== "POST") {
    return json(req, 405, { error: "method_not_allowed" });
  }

  let body: InviteBody;
  try {
    body = (await req.json()) as InviteBody;
  } catch {
    return json(req, 400, { error: "invalid_json" });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json(req, 400, { error: "email_invalido" });
  }

  const fullName =
    typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "";
  const role = (ROLES as readonly string[]).includes(String(body.role))
    ? (body.role as Role)
    : "salesperson";

  let callerCtx: Awaited<ReturnType<typeof getUserClient>>;
  try {
    callerCtx = await getUserClient(req);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return json(req, 401, { error: "unauthorized" });
    }
    throw error;
  }

  try {
    await requireAdmin(callerCtx);
  } catch {
    return json(req, 403, { error: "forbidden" });
  }

  let service: ReturnType<typeof getServiceClient>;
  try {
    service = getServiceClient(
      "convite cria conta em auth.users, que nenhum client anon ou autenticado pode criar",
    );
  } catch {
    return json(req, 503, { error: "invite_unavailable" });
  }

  const origin = req.headers.get("origin") ?? "";
  const redirectTo = origin.startsWith("http") ? `${origin}/login` : undefined;

  const { data, error } = await service.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName || email.split("@")[0] },
    ...(redirectTo ? { redirectTo } : {}),
  });

  if (error) {
    const message = error.message ?? "";
    if (/already|registered|exists/i.test(message)) {
      return json(req, 409, { error: "email_ja_cadastrado" });
    }
    console.error("[admin-invite-user] invite failed:", message);
    return json(req, 502, { error: "falha_no_envio_do_convite" });
  }

  const userId = data?.user?.id ?? null;

  if (userId && role !== "salesperson") {
    const { error: roleError } = await service
      .from("user_roles")
      .insert({ user_id: userId, role });
    if (roleError && !/duplicate|unique/i.test(roleError.message ?? "")) {
      // O convite ja saiu; o papel extra e o unico ponto que falhou.
      console.error("[admin-invite-user] role insert failed:", roleError.message);
      return json(req, 200, {
        invited: true,
        userId,
        email,
        role: "salesperson",
        roleWarning: "papel_solicitado_nao_aplicado",
      });
    }
  }

  return json(req, 200, { invited: true, userId, email, role, invitedBy: callerCtx.userId });
}));
