import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import {
  getUserClient,
  requireAdmin,
  UnauthorizedError,
} from '../_shared/auth-client.ts';

/**
 * Diagnostico de secrets de IA (F1113).
 *
 * O `health` publico nao pode fazer isso: ele responde sem auth e um
 * `has_openrouter_key: false` na rua e sinal de infraestrutura para qualquer
 * um. Aqui a checagem e admin-only e devolve **so booleano** — o valor da
 * chave nunca sai da function, nem truncado, nem em hash.
 *
 * Serve para responder em um request "a analise de call parou porque o
 * provedor caiu ou porque a chave sumiu do cofre?".
 */
const SECRETS = [
  { name: 'DEEPSEEK_API_KEY', usadoPor: 'analise de call, QBR, forecast, coaching' },
  { name: 'OPENROUTER_API_KEY', usadoPor: 'busca semantica e transcricao de gravacao' },
  { name: 'ELEVENLABS_API_KEY', usadoPor: 'transcricao e diarizacao de gravacao' },
  { name: 'TWILIO_ACCOUNT_SID', usadoPor: 'MFA por SMS e gravacao via Twilio' },
  { name: 'TWILIO_AUTH_TOKEN', usadoPor: 'MFA por SMS e gravacao via Twilio' },
  { name: 'RESEND_API_KEY', usadoPor: 'e-mail transacional' },
] as const;

function presenca(valor: string | undefined): { presente: boolean; tamanho: number | null } {
  if (!valor) return { presente: false, tamanho: null };
  return { presente: true, tamanho: valor.length };
}

Deno.serve(
  withRequestId('secrets-health', async (req, ctx) => {
    const cors = getCorsHeaders(req);
    const json = (body: Record<string, unknown>, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'GET' && req.method !== 'POST') {
      return json({ ok: false, error: 'method_not_allowed' }, 405);
    }

    let caller;
    try {
      caller = await getUserClient(req);
      await requireAdmin(caller);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return json({ ok: false, error: 'forbidden' }, 403);
      }
      ctx.log('error', 'auth_failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      return json({ ok: false, error: 'internal_error' }, 500);
    }

    const secrets = SECRETS.map((def) => {
      const { presente, tamanho } = presenca(Deno.env.get(def.name));
      // `tamanho` ajuda a distinguir "vazia" de "preenchida com lixo" sem
      // revelar o valor: chaves reais tem tamanho estavel por provedor.
      return { name: def.name, usado_por: def.usadoPor, presente, tamanho };
    });

    const faltando = secrets.filter((s) => !s.presente).map((s) => s.name);
    ctx.log(faltando.length > 0 ? 'warn' : 'info', 'secrets_health_checked', {
      faltando: faltando.length,
    });

    return json({
      ok: faltando.length === 0,
      checado_em: new Date().toISOString(),
      secrets,
      faltando,
    });
  }),
);