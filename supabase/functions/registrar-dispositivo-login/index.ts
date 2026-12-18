/**
 * registrar-dispositivo-login — porta de entrada do front para o aviso de
 * login em aparelho novo.
 *
 * Causa de existir: `new-device-alert` é função interna. O gate
 * `isInternalServiceRequest` exige o header Authorization com a
 * `service_role` (supabase/functions/_shared/internal-service-auth.ts), e o
 * contrato `_shared/gate_de_autenticacao_contract_test.ts:23` a mantém nessa
 * lista. O navegador não tem — nem pode ter — essa chave. Sem um chamador do
 * lado do servidor, a tela de Dispositivos Conhecidos prometia um e-mail que
 * ninguém disparava.
 *
 * O que esta função faz: autentica o usuário pelo JWT, deriva do próprio token
 * quem é (nunca do corpo do request) e encadeia `new-device-alert` com a
 * service_role, no mesmo padrão de `webhook-outbox-drain` -> `dispatch-webhook`
 * (getServiceRoleKey). Quem decide se o aparelho é novo, grava a linha e manda
 * o e-mail continua sendo `new-device-alert`: aqui não há segunda escrita em
 * `known_devices`, para não existir dono duplicado da decisão.
 *
 * Por que user_id/user_email saem do JWT: aceitar esses campos do corpo
 * deixaria qualquer usuário autenticado disparar e-mail de "novo dispositivo"
 * para o endereço de outra pessoa.
 */
import { getUserClient, getServiceRoleKey, UnauthorizedError } from '../_shared/auth-client.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { errorEnvelope, jsonResponse } from '../_shared/http-envelope.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { fetchWithTrace } from '../_shared/fetch-with-timeout.ts';

interface CorpoDoRequest {
  device_fingerprint?: unknown;
  browser?: unknown;
  os?: unknown;
}

/** Primeiro IP da cadeia de proxy; mesma leitura de `_shared/rate-limit.ts`. */
function ipDoCliente(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

/** Texto curto e sem caractere de controle, para não poluir o e-mail. */
function textoCurto(valor: unknown, padrao: string): string {
  if (typeof valor !== 'string') return padrao;
  // deno-lint-ignore no-control-regex -- os control chars são o alvo: é esta
  // função que os remove para não poluírem o corpo do e-mail de aviso.
  const limpo = valor.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
  return limpo || padrao;
}

const handler = withRequestId(
  'registrar-dispositivo-login',
  async (req, ctx): Promise<Response> => {
    const log = ctx.log;

    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: getCorsHeaders(req) });
    }

    if (req.method !== 'POST') {
      return errorEnvelope('BAD_REQUEST', 'Use POST.', { requestId: ctx.requestId });
    }

    let userId: string;
    let email: string | null;
    try {
      const auth = await getUserClient(req);
      userId = auth.userId;
      email = auth.email;
    } catch (erro) {
      if (erro instanceof UnauthorizedError) {
        log('warn', 'registrar_dispositivo_sem_sessao');
        return errorEnvelope('UNAUTHORIZED', 'Sessão inválida ou expirada.', {
          requestId: ctx.requestId,
        });
      }
      throw erro;
    }

    let corpo: CorpoDoRequest;
    try {
      corpo = (await req.json()) as CorpoDoRequest;
    } catch {
      return errorEnvelope('BAD_REQUEST', 'Corpo JSON inválido.', { requestId: ctx.requestId });
    }

    const impressao = textoCurto(corpo.device_fingerprint, '');
    if (!impressao) {
      return errorEnvelope('BAD_REQUEST', 'device_fingerprint é obrigatório.', {
        requestId: ctx.requestId,
      });
    }

    // Sem e-mail no token não há para onde avisar. Não é erro do chamador: a
    // conta existe, só não tem endereço (login por telefone/OAuth sem e-mail).
    if (!email) {
      log('info', 'registrar_dispositivo_sem_email', { user_id: userId });
      return jsonResponse(
        { is_new: false, notificado: false, motivo: 'conta sem e-mail' },
        { requestId: ctx.requestId },
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      log('error', 'supabase_url_ausente');
      return errorEnvelope('INTERNAL_ERROR', 'SUPABASE_URL não configurada.', {
        requestId: ctx.requestId,
      });
    }

    const chaveInterna = getServiceRoleKey(
      'registrar-dispositivo-login encadeia new-device-alert, que é função interna',
    );

    const resposta = await fetchWithTrace(
      `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/new-device-alert`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${chaveInterna}`,
        },
        body: JSON.stringify({
          user_id: userId,
          user_email: email,
          device_fingerprint: impressao,
          browser: textoCurto(corpo.browser, 'Desconhecido'),
          os: textoCurto(corpo.os, 'Desconhecido'),
          // IP lido no servidor: o cliente não tem como forjar o que aparece
          // no e-mail de alerta.
          ip_address: ipDoCliente(req),
        }),
      },
      {
        requestId: ctx.requestId,
        fnName: 'registrar-dispositivo-login',
        operation: 'new_device_alert',
      },
    );

    if (!resposta.ok) {
      const detalhe = await resposta.text().catch(() => '');
      log('error', 'new_device_alert_falhou', {
        user_id: userId,
        status: resposta.status,
      });
      return errorEnvelope('UPSTREAM_ERROR', 'Não foi possível registrar o dispositivo.', {
        requestId: ctx.requestId,
        details: { status: resposta.status, body: detalhe.slice(0, 300) },
      });
    }

    const resultado = (await resposta.json().catch(() => ({}))) as { is_new?: boolean };
    log('info', 'dispositivo_registrado', { user_id: userId, is_new: resultado.is_new === true });

    return jsonResponse(
      { is_new: resultado.is_new === true, notificado: resultado.is_new === true },
      { requestId: ctx.requestId },
    );
  },
);

Deno.serve(handler);
