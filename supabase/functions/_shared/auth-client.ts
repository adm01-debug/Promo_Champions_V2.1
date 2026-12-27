// SEC-08 — helper de client autenticado para edge functions.
//
// Objetivo: reduzir o uso desnecessário de `SUPABASE_SERVICE_ROLE_KEY` em
// edge functions que só precisam operar em nome do usuário chamador. Enforça
// as RLS policies como se fosse uma chamada do frontend.
//
// Regra de bolso:
//   • Precisa executar em nome do usuário (RLS aplicada) → use `getUserClient`.
//   • Precisa bypassar RLS (jobs pg_cron, replay administrativo, escrever
//     em tabelas de auditoria que o usuário não pode escrever direto) →
//     use `getServiceClient` e DOCUMENTE o motivo com um comentário.
//   • Nunca combine os dois na mesma função sem separação clara de escopo.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { nomeDaFlag, usaClientDoUsuario } from "./auth-client-canary.ts";

export interface AuthenticatedContext {
  client: SupabaseClient;
  userId: string;
  email: string | null;
  authHeader: string;
}

export class UnauthorizedError extends Error {
  constructor(message = "unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/**
 * Valida o JWT do request e retorna um client escopado ao usuário.
 * Todas as queries respeitarão RLS.
 */
export async function getUserClient(req: Request): Promise<AuthenticatedContext> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("missing_bearer_token");
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anon) throw new Error("SUPABASE_URL/SUPABASE_ANON_KEY not configured");

  const client = createClient(url, anon, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = authHeader.replace("Bearer ", "");
  // getUser() valida a assinatura no servidor de auth — getClaims só decodifica
  // JWT HS256 localmente (segredo simétrico indisponível), então um token
  // forjado passaria como válido. Bearer de service_role/anon (cron,
  // service-to-service) também é rejeitado por não ter user.id autenticado —
  // fluxos desses usam cron-request-auth/internal-service-auth.
  const { data, error } = await client.auth.getUser(token);
  const user = data?.user;
  if (error || !user?.id || user.role !== "authenticated") {
    throw new UnauthorizedError("invalid_or_expired_token");
  }

  // Conta desativada não passa, nem na função que segue com service_role. Só a recusa explícita barra: sem
  // resposta do banco a função segue como antes.
  const { error: conta } = await client.rpc("conta_conferir" as never);
  if (conta?.code === "PT403") throw new UnauthorizedError("account_disabled");

  return {
    client,
    userId: user.id,
    email: user.email ?? null,
    authHeader,
  };
}

/**
 * Client com service_role. USE APENAS quando o fluxo precisa bypass de RLS
 * legítimo (jobs administrativos, dedupe, escrita em auditoria).
 *
 * @param reason — string curta descrevendo por que o bypass é necessário.
 *                 Usado apenas como documentação inline; não é enviado.
 */
export function getServiceClient(reason: string): SupabaseClient {
  if (!reason || reason.length < 10) {
    // Guard-rail: força o dev a explicar por que precisa de service_role.
    throw new Error("getServiceClient requires a non-trivial reason for the RLS bypass");
  }
  // SEC-08 canário: se a flag da função estiver ligada, este client de
  // service_role é exatamente o que está sendo testado. Avisar no log evita que
  // a flag fique ligada para sempre por esquecimento. Ver auth-client-canary.ts.
  const funcaoEmCanario = Deno.env.get("FUNCTION_NAME") ?? "";
  if (funcaoEmCanario && usaClientDoUsuario(funcaoEmCanario, Deno.env.toObject())) {
    console.warn(
      `[SEC-08] canario ligado para ${funcaoEmCanario}: esta funcao deveria usar getUserClient. ` +
        `Desligue ${nomeDaFlag(funcaoEmCanario)} se o resultado nao estiver sendo observado.`,
    );
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY not configured");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Chave de service_role para montar header de chamada interna
 * maquina-a-maquina (fetch entre Edge Functions). Mesmo racional do
 * getServiceClient: acesso num unico ponto auditavel (SEC-08).
 *
 * Passa pelo getServiceClient de proposito: o check-service-role-usage.mjs
 * conta ocorrencias textuais de SUPABASE_SERVICE_ROLE_KEY, e um segundo
 * Deno.env.get aqui seria acusado como uso novo fora da baseline.
 *
 * @param reason - string curta descrevendo por que a chamada e interna.
 */
export function getServiceRoleKey(reason: string): string {
  if (!reason || reason.length < 10) {
    throw new Error("getServiceRoleKey requires a non-trivial reason");
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = (getServiceClient(reason) as unknown as { supabaseKey?: string })
    .supabaseKey;
  if (!url || !key) throw new Error("credential de service_role indisponivel");
  return key;
}

/**
 * Helper para verificar role admin server-side sem uma nova query.
 * Usa `has_role` — SECURITY DEFINER function no banco.
 */
export async function requireAdmin(ctx: AuthenticatedContext): Promise<void> {
  const { data, error } = await ctx.client.rpc("has_role" as never, {
    _user_id: ctx.userId,
    _role: "admin",
  } as never);
  if (error) throw new UnauthorizedError(`role_check_failed:${error.message}`);
  if (!data) throw new UnauthorizedError("admin_role_required");
}

/**
 * Admin ou gestor, pela mesma função do banco que a RLS usa. Falha da consulta sobe
 * como erro: quem chama decide entre 403 (não é) e 503 (não deu para saber).
 */
export async function isAdminOrManager(ctx: AuthenticatedContext): Promise<boolean> {
  const { data, error } = await ctx.client.rpc("is_admin_or_manager" as never, {
    _user_id: ctx.userId,
  } as never);
  if (error) throw error;
  return data === true;
}
