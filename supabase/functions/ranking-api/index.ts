import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { type ErrorCode, errorEnvelope } from "../_shared/http-envelope.ts";
import { ehMembroDoTime, idsDoTime, montarMembros, type PessoaDoTime } from "./time.ts";

// Mesmo validador de send-transactional-email: formato são + anti-CRLF.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidEmail(email: string): boolean {
  return typeof email === "string" && email.length <= 254 &&
    !/[\r\n]/.test(email) && EMAIL_RE.test(email);
}

const VALID_ROLES = new Set(["sdr", "closer", "hybrid"]);

async function validateToken(token: string) {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
  
  const { data, error } = await supabase.rpc("validate_api_token", { p_token: token });
  if (error || !data || data.length === 0) return null;
  return data[0];
}

function getServiceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

/**
 * Carrega o time e quem pertence a ele. `team_members` NAO existe no banco —
 * o modelo e `teams.sdr_id` (o SDR) + `team_closers.closer_id` (os closers).
 * Ver supabase/functions/ranking-api/time.ts.
 */
async function carregarTime(supabase: ReturnType<typeof getServiceClient>, teamId: string) {
  const [timeRes, closersRes] = await Promise.all([
    supabase
      .from("teams")
      // `description` nao existe em public.teams: pedi-la fazia o PostgREST
      // responder erro nesta rota.
      .select("id, name, is_active, inactivity_days, sdr_id, created_at")
      .eq("id", teamId)
      .maybeSingle(),
    supabase.from("team_closers").select("closer_id").eq("team_id", teamId).limit(200),
  ]);
  const erro = timeRes.error?.message ?? closersRes.error?.message ?? null;
  const time = (timeRes.data ?? null) as
    | { id: string; name: string; is_active: boolean; inactivity_days: number; sdr_id: string | null; created_at: string }
    | null;
  const closerIds = ((closersRes.data ?? []) as { closer_id: string | null }[]).map((c) => c.closer_id);
  return { time, sdrId: time?.sdr_id ?? null, closerIds, erro };
}

Deno.serve(withRequestId("ranking-api", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const headers = { ...corsHeaders, "Content-Type": "application/json" };
  const falha = (code: ErrorCode, message: string, status?: number) =>
    errorEnvelope(code, message, { status, requestId: ctx.requestId });

  const limited = enforceRateLimit(req, {
    name: "ranking-api",
    limit: 60,
    windowSeconds: 60,
  });
  if (limited) return limited;

  try {
    const rawToken = req.headers.get("authorization");
    if (!rawToken) {
      return falha("FORBIDDEN", "Token de autenticação ausente");
    }
    // Aceita tanto o token cru quanto o formato padrão "Bearer <token>".
    const token = rawToken.replace(/^Bearer\s+/i, "");

    const tokenData = await validateToken(token);
    if (!tokenData) {
      return falha("FORBIDDEN", "Token inválido ou expirado");
    }

    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    // Path after /ranking-api/v2/...
    const route = pathParts.slice(pathParts.indexOf("v2") + 1).join("/");
    
    const supabase = getServiceClient();

    // ===== USER ROUTES =====
    if (req.method === "GET" && route === "users") {
      if (tokenData.team_id) {
        const { sdrId, closerIds, erro } = await carregarTime(supabase, tokenData.team_id);
        if (erro) {
          ctx.log("error", "db_error", { detail: erro });
          return falha("BAD_REQUEST", "db_error");
        }
        const data = await chunkedIn<Record<string, unknown>>(
          idsDoTime(sdrId, closerIds),
          (chunk) => supabase
            .from("salespeople")
            .select("id, name, email, avatar_url, role, score_total, is_active")
            .eq("is_active", true)
            .in("id", chunk),
          { parallel: true, label: "ranking-api.users" },
        );
        return new Response(JSON.stringify({ data }), { status: 200, headers });
      }

      const { data, error } = await supabase
        .from("salespeople")
        .select("id, name, email, avatar_url, role, score_total, is_active")
        .eq("eh_teste", false)
        .eq("is_active", true)
        .limit(500);

      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }
      return new Response(JSON.stringify({ data }), { status: 200, headers });
    }

    if (req.method === "GET" && route.startsWith("user/") && !route.includes("create") && !route.includes("edit")) {
      const userId = route.split("/")[1];

      if (tokenData.team_id) {
        const { sdrId, closerIds } = await carregarTime(supabase, tokenData.team_id);
        if (!ehMembroDoTime(userId, sdrId, closerIds)) {
          return falha("NOT_FOUND", "Usuário não encontrado");
        }
      }

      const { data, error } = await supabase
        .from("salespeople")
        .select("id, name, email, avatar_url, role, score_total, is_active")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }
      if (!data) return falha("NOT_FOUND", "Usuário não encontrado");
      return new Response(JSON.stringify({ data }), { status: 200, headers });
    }

    if (req.method === "POST" && route === "user/create") {
      const body = await req.json();
      const { name, email } = body;
      if (!name || !email) {
        return falha("BAD_REQUEST", "Campos 'name' e 'email' são obrigatórios");
      }
      if (typeof name !== "string" || name.trim().length === 0 || name.length > 200) {
        return falha("BAD_REQUEST", "Campo 'name' inválido (1-200 caracteres)", 422);
      }
      if (!isValidEmail(email)) {
        return falha("BAD_REQUEST", "Campo 'email' com formato inválido", 422);
      }
      if (body.role != null && !VALID_ROLES.has(body.role)) {
        return falha("BAD_REQUEST", "Campo 'role' inválido (sdr|closer|hybrid)", 422);
      }

      // Token de time cria o vendedor dentro do próprio time: `sdr` ocupa a
      // vaga de SDR (só se vazia), `closer` e `hybrid` entram como closer.
      const role = body.role || "hybrid";
      if (tokenData.team_id) {
        const { time, sdrId, erro } = await carregarTime(supabase, tokenData.team_id);
        if (erro || !time) {
          ctx.log("error", "db_error", { detail: erro ?? "time do token não encontrado" });
          return falha("BAD_REQUEST", "db_error");
        }
        if (role === "sdr" && sdrId) {
          return falha("CONFLICT", "O time do token já tem um SDR");
        }
      }

      // Check existing
      const { data: existing } = await supabase.from("salespeople").select("id").eq("email", email).maybeSingle();
      if (existing) {
        return falha("CONFLICT", "Usuário com este email já existe");
      }

      const { data, error } = await supabase.from("salespeople").insert({
        name: name.trim(),
        email,
        role,
        is_active: true,
      }).select("id, name, email, role").single();

      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }
      if (tokenData.team_id) {
        let vinculado: boolean;
        let detalhe: string | undefined;
        if (role === "sdr") {
          const res = await supabase
            .from("teams")
            .update({ sdr_id: data.id })
            .eq("id", tokenData.team_id)
            .is("sdr_id", null)
            .select("id");
          vinculado = !res.error && (res.data?.length ?? 0) > 0;
          detalhe = res.error?.message;
        } else {
          const res = await supabase
            .from("team_closers")
            .insert({ team_id: tokenData.team_id, closer_id: data.id });
          vinculado = !res.error;
          detalhe = res.error?.message;
        }
        if (!vinculado) {
          // Sem o vínculo o vendedor ficaria fora do time do token: desfaz o insert.
          const desfeito = await supabase.from("salespeople").delete().eq("id", data.id);
          ctx.log("error", "vinculo_time_failed", {
            detail: detalhe ?? "vaga de SDR ocupada",
            salesperson_id: data.id,
            desfeito: !desfeito.error,
          });
          return falha("BAD_REQUEST", "db_error");
        }
      }
      return new Response(JSON.stringify({ data, message: "Usuário criado com sucesso" }), { status: 200, headers });
    }

    // ===== TEAM ROUTES =====
    if (req.method === "GET" && route === "team") {
      if (!tokenData.team_id) {
        return falha("BAD_REQUEST", "Token não vinculado a um time");
      }
      const { time, closerIds, erro } = await carregarTime(supabase, tokenData.team_id);
      if (erro) {
        ctx.log("error", "db_error", { detail: erro });
        return falha("BAD_REQUEST", "db_error");
      }
      return new Response(
        JSON.stringify({ data: time ? { ...time, closers_count: closerIds.length } : null }),
        { status: 200, headers },
      );
    }

    if (req.method === "GET" && route === "team/users") {
      if (!tokenData.team_id) {
        return falha("BAD_REQUEST", "Token não vinculado a um time");
      }
      const { sdrId, closerIds, erro } = await carregarTime(supabase, tokenData.team_id);
      if (erro) {
        ctx.log("error", "db_error", { detail: erro });
        return falha("BAD_REQUEST", "db_error");
      }
      const idsDosMembros = [sdrId, ...closerIds].filter((id): id is string => !!id);
      const pessoas = idsDosMembros.length
        ? await chunkedIn<PessoaDoTime>(
            idsDosMembros,
            (chunk) => supabase
              .from("salespeople")
              .select("id, name, email, avatar_url, score_total")
              .in("id", chunk),
            { parallel: true, label: "ranking-api.team-users" },
          )
        : [];
      return new Response(
        JSON.stringify({ data: montarMembros(sdrId, closerIds, pessoas) }),
        { status: 200, headers },
      );
    }

    if (req.method === "GET" && route === "team/logs") {
      if (!tokenData.team_id) {
        return falha("BAD_REQUEST", "Token não vinculado a um time");
      }
      // First resolve which salesperson_ids belong to this team, then filter
      // logs to those members — prevents cross-team data leakage.
      const { sdrId, closerIds, erro } = await carregarTime(supabase, tokenData.team_id);
      if (erro) {
        ctx.log("error", "db_error", { detail: erro });
        return falha("BAD_REQUEST", "db_error");
      }
      const memberIds = montarMembros(sdrId, closerIds, []).map((m) => m.salesperson_id);
      if (memberIds.length === 0) {
        return new Response(JSON.stringify({ data: [] }), { status: 200, headers });
      }

      const data = await chunkedIn<Record<string, unknown>>(
        memberIds,
        (chunk) => supabase
          .from("score_change_logs")
          .select("id, salesperson_id, changed_by, operation, field_name, old_value, new_value, change_value, created_at")
          .in("salesperson_id", chunk)
          .order("created_at", { ascending: false })
          .limit(100),
        { parallel: true, label: "ranking-api.score-changes" },
      );
      return new Response(JSON.stringify({ data: data.slice(0, 100) }), { status: 200, headers });
    }

    if (req.method === "GET" && route === "team/addfields") {
      if (!tokenData.team_id) {
        return falha("BAD_REQUEST", "Token não vinculado a um time");
      }
      const { data, error } = await supabase
        .from("team_custom_fields")
        .select("id, field_key, field_label, field_type, is_active")
        .eq("team_id", tokenData.team_id)
        .eq("is_active", true)
        .limit(100);

      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }
      return new Response(JSON.stringify({ data }), { status: 200, headers });
    }

    // ===== SCORE EDIT ROUTES =====
    if (req.method === "PUT" && route === "team/user/edit/total") {
      const body = await req.json();
      const { email, type, value, set_value } = body;

      if (!email || !type || value === undefined) {
        return falha("BAD_REQUEST", "Campos 'email', 'type' e 'value' são obrigatórios");
      }

      if (!["ADD", "REM", "SET"].includes(type)) {
        return falha("BAD_REQUEST", "Tipo deve ser ADD, REM ou SET");
      }

      const numValue = Number(value);
      if (isNaN(numValue)) {
        return falha("BAD_REQUEST", "Valor deve ser numérico");
      }

      const { data: user, error: userErr } = await supabase
        .from("salespeople")
        .select("id, score_total")
        .eq("email", email)
        .maybeSingle();

      if (userErr || !user) {
        return falha("NOT_FOUND", "Usuário não encontrado");
      }

      if (tokenData.team_id) {
        const { sdrId, closerIds } = await carregarTime(supabase, tokenData.team_id);
        if (!ehMembroDoTime(user.id, sdrId, closerIds)) {
          return falha("NOT_FOUND", "Usuário não encontrado");
        }
      }

      const oldScore = Number(user.score_total) || 0;
      let newScore: number;

      if (set_value || type === "SET") {
        newScore = numValue;
      } else if (type === "ADD") {
        newScore = oldScore + numValue;
      } else {
        newScore = Math.max(0, oldScore - numValue);
      }

      const { error: updateErr } = await supabase
        .from("salespeople")
        .update({ score_total: newScore })
        .eq("id", user.id);

      if (updateErr) {
        ctx.log("error", "db_error", { detail: updateErr.message });
        return falha("BAD_REQUEST", "db_error");
      }

      // Log the change
      await supabase.from("score_change_logs").insert({
        salesperson_id: user.id,
        changed_by: "api",
        operation: type,
        field_name: "total",
        old_value: oldScore,
        new_value: newScore,
        change_value: numValue,
        api_token_id: tokenData.token_id,
      });

      return new Response(JSON.stringify({
        data: { email, old_score: oldScore, new_score: newScore, operation: type },
        message: "Pontuação atualizada com sucesso"
      }), { status: 200, headers });
    }

    if (req.method === "PUT" && route.startsWith("team/user/edit/addfield/")) {
      const userId = route.split("/").pop();
      const body = await req.json();
      const { fieldid, value, set_points } = body;

      if (!fieldid || value === undefined) {
        return falha("BAD_REQUEST", "Campos 'fieldid' e 'value' são obrigatórios");
      }

      if (tokenData.team_id) {
        const { sdrId, closerIds } = await carregarTime(supabase, tokenData.team_id);
        if (!ehMembroDoTime(userId, sdrId, closerIds)) {
          return falha("NOT_FOUND", "Usuário não encontrado");
        }
      }

      // Get current value
      const { data: currentVal } = await supabase
        .from("salesperson_custom_field_values")
        .select("id, numeric_value")
        .eq("salesperson_id", userId)
        .eq("field_id", fieldid)
        .maybeSingle();

      const oldValue = currentVal?.numeric_value || 0;
      const newValue = set_points ? Number(value) : oldValue + Number(value);

      const { error } = await supabase
        .from("salesperson_custom_field_values")
        .upsert({
          salesperson_id: userId,
          field_id: fieldid,
          numeric_value: newValue,
          updated_at: new Date().toISOString(),
        }, { onConflict: "salesperson_id,field_id" });

      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }

      // Log
      await supabase.from("score_change_logs").insert({
        salesperson_id: userId,
        changed_by: "api",
        operation: set_points ? "SET" : "ADD",
        field_name: fieldid,
        old_value: oldValue,
        new_value: newValue,
        change_value: Number(value),
        api_token_id: tokenData.token_id,
      });

      return new Response(JSON.stringify({
        data: { user_id: userId, field_id: fieldid, old_value: oldValue, new_value: newValue },
        message: "Campo adicional atualizado"
      }), { status: 200, headers });
    }

    // ===== COMPANY ROUTES =====
    if (req.method === "GET" && route === "company") {
      return new Response(JSON.stringify({
        data: {
          name: tokenData.company_name,
          token_id: tokenData.token_id,
        }
      }), { status: 200, headers });
    }

    if (req.method === "GET" && route === "company/users") {
      // Scope to team members when the token is team-scoped, falling back to
      // all active salespeople only when the token has company-wide scope.
      type UserRow = { id: string; name: string; email: string | null; avatar_url: string | null; role: string | null; score_total: number | null; is_active: boolean };

      if (tokenData.team_id) {
        const { sdrId, closerIds } = await carregarTime(supabase, tokenData.team_id);
        const memberIds = montarMembros(sdrId, closerIds, []).map((m) => m.salesperson_id);
        if (memberIds.length === 0) {
          return new Response(JSON.stringify({ data: [] }), { status: 200, headers });
        }
        const data = await chunkedIn<UserRow>(
          memberIds,
          (chunk) => supabase
            .from("salespeople")
            .select("id, name, email, avatar_url, role, score_total, is_active")
            .in("id", chunk)
            .order("name"),
          { parallel: true, label: "ranking-api.company-users" },
        );
        return new Response(JSON.stringify({ data: data.slice(0, 500) }), { status: 200, headers });
      }

      // Company-wide token: still only return active users.
      const { data, error } = await supabase
        .from("salespeople")
        .select("id, name, email, avatar_url, role, score_total, is_active")
        .eq("eh_teste", false)
        .eq("is_active", true)
        .order("name")
        .limit(500);
      if (error) {
        ctx.log("error", "db_error", { detail: error.message });
        return falha("BAD_REQUEST", "db_error");
      }
      return new Response(JSON.stringify({ data }), { status: 200, headers });
    }

    return falha("NOT_FOUND", `Rota não encontrada: ${route}`);

  } catch (err) {
    ctx.log("error", "ranking_api_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return falha("INTERNAL_ERROR", "internal_error");
  }
}));
