// Helpers puros da edge function `webauthn` — extraídos para permitir
// `deno test` sem subir o handler. Sem dependências externas.

/** Uint8Array → base64url (sem padding), formato que o SimpleWebAuthn usa. */
export function bytesToBase64url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url (com ou sem padding) → Uint8Array. Lanca erro em input invalido. */
export function base64urlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Origens aceitas para verifyRegistrationResponse/verifyAuthenticationResponse.
 * O rpId é decidido pelo servidor (ver `resolverRpId`); aceitamos
 * `https://<rpId>` e,
 * como fallback, o Origin do request quando o hostname dele casa com o rpId
 * (subdomínio incluso) ou é localhost — caso de dev e previews.
 */
export function expectedOrigins(originHeader: string | null, rpId: string): string[] {
  const origins = new Set<string>([`https://${rpId}`]);

  if (originHeader) {
    try {
      const host = new URL(originHeader).hostname;
      const matchesRp = host === rpId || host.endsWith(`.${rpId}`);
      const isLocal = host === 'localhost' || host === '127.0.0.1';
      if (matchesRp || isLocal) {
        origins.add(originHeader);
      }
    } catch {
      // Origin malformado é ignorado — a verificação falha sem origem válida.
    }
  }

  return [...origins];
}

/**
 * RP IDs que o SERVIDOR aceita no WebAuthn.
 *
 * POR QUE ISSO EXISTE
 *
 * `webauthn/index.ts:144` fazia
 *
 * ```ts
 * const rpId = body.rpId || req.headers.get(RP_ID_HEADER) || new URL(req.url).hostname;
 * ```
 *
 * e usava esse valor como `rpID` ao gerar as options e como `expectedRPID` ao
 * verificar registro e autenticação. Ou seja: **quem decidia o domínio da
 * credencial era o cliente**. O RP ID é a amarra da credencial ao domínio — é
 * ele que impede uma credencial criada aqui de ser usada por outro site (e
 * vice-versa). Aceitá-lo do corpo do request tira essa amarra.
 *
 * A decisão passa a ser do servidor, a partir da mesma allowlist de origens que
 * o resto do sistema já usa (`allowedOriginPatterns` em `cors.ts`), com
 * `WEBAUTHN_RP_IDS` para sobrepor quando for preciso (preview, domínio novo).
 */
export function rpIdsPermitidos(
  envValue: string | undefined,
  padroesDeOrigem: string[],
): string[] {
  const doEnv = (envValue ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (doEnv.length > 0) return [...new Set(doEnv)];

  const ids: string[] = [];
  for (const padrao of padroesDeOrigem) {
    const host = hostDoPadrao(padrao);
    if (host) ids.push(host);
  }
  return [...new Set(ids)];
}

/** `https://*.exemplo.com:8080/x` → `exemplo.com`; curinga no meio → `null`. */
function hostDoPadrao(padrao: string): string | null {
  let host = padrao.trim().replace(/^https?:\/\//i, '');
  host = host.replace(/\/.*$/, '').replace(/:.*$/, '');
  if (!host) return null;
  // `*.promobrindes.com.br` → `promobrindes.com.br`: no WebAuthn o RP ID é o
  // domínio registrável e já vale para os subdomínios.
  if (host.startsWith('*.')) host = host.slice(2);
  // Curinga no meio (`promo-champions-v2-1*.vercel.app`) não dá RP ID seguro:
  // o sufixo registrável seria `vercel.app`, o que deixaria qualquer site em
  // vercel.app usar as credenciais daqui. Preview que precise de WebAuthn
  // entra explicitamente em WEBAUTHN_RP_IDS.
  if (host.includes('*')) return null;
  return host.toLowerCase();
}

export type ResolucaoDoRpId =
  | { ok: true; rpId: string }
  | { ok: false; motivo: 'rp_id_nao_configurado' | 'rp_id_nao_permitido' };

/**
 * Decide o RP ID da operação. Sem pedido do cliente, usa o primeiro permitido
 * (o domínio canônico). Com pedido, só aceita se estiver na lista do servidor.
 */
export function resolverRpId(
  solicitado: string | null | undefined,
  permitidos: string[],
): ResolucaoDoRpId {
  if (permitidos.length === 0) return { ok: false, motivo: 'rp_id_nao_configurado' };
  const pedido = (solicitado ?? '').trim().toLowerCase();
  if (!pedido) return { ok: true, rpId: permitidos[0] };
  if (permitidos.includes(pedido)) return { ok: true, rpId: pedido };
  return { ok: false, motivo: 'rp_id_nao_permitido' };
}
