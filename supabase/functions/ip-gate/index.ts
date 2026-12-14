// ip-gate ? decide se o login deve ser recusado por causa do IP.
//
// Por que uma function e nao as RPCs direto do navegador (medido em producao
// em 14/12/2026): `is_ip_blocked` e `is_ip_whitelisted` sao SECURITY DEFINER e
// a ACL delas e postgres/service_role/authenticated ? sem anon. O portao roda no
// formulario de login, antes de existir sessao, entao a consulta do navegador
// voltava HTTP 401 42501 e o bloqueio nunca chegava a valer.
//
// Conceder EXECUTE dessas duas funcoes para anon deixaria qualquer visitante
// sondando se um IP esta bloqueado ou liberado. Aqui o service_role faz a
// leitura e o navegador recebe apenas o resultado para o IP dele mesmo ? o IP
// vem do header do gateway, nunca do corpo do pedido.
//
// Resposta 200: { ip, bloqueado, liberadoPorWhitelist }
//   ip nulo/ausente = o gateway nao informou o endereco; o app falha aberto.
// Resposta 503: { error: "ip_gate_unavailable" } ? leitura do banco falhou.

import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { validateString } from "../_shared/validation.ts";

/** Aceita IPv4/IPv6 textual; recusa espaco, virgula e caractere estranho. */
const IP_PLAUSIVEL = /^[0-9a-fA-F:.]{3,45}$/;

function ipDoGateway(req: Request): string {
  const bruto =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "";
  return bruto.trim();
}

Deno.serve(
  withRequestId("ip-gate", async (req, _ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const ip = ipDoGateway(req);
    const formaInvalida =
      validateString(ip, "ip", { required: true, maxLength: 45 }) !== null ||
      !IP_PLAUSIVEL.test(ip);

    if (formaInvalida) {
      return new Response(
        JSON.stringify({ ip: null, bloqueado: false, liberadoPorWhitelist: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = getServiceClient(
      "portao de IP do login: as duas RPCs de bloqueio nao tem EXECUTE para anon",
    );

    const [bloqueio, whitelist] = await Promise.all([
      supabase.rpc("is_ip_blocked", { check_ip: ip }),
      supabase.rpc("is_ip_whitelisted", { check_ip: ip }),
    ]);

    if (bloqueio.error || whitelist.error) {
      console.error("[ip-gate] leitura do banco falhou", bloqueio.error ?? whitelist.error);
      return new Response(JSON.stringify({ error: "ip_gate_unavailable" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        ip,
        bloqueado: bloqueio.data === true,
        liberadoPorWhitelist: whitelist.data === true,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }),
);
