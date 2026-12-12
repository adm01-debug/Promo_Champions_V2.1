// Assinatura dos webhooks de saida.
//
// Etapa 185 (A-108): a assinatura original cobria so o corpo, entao um POST
// capturado podia ser reexecutado pelo receptor. O formato v2 assina
// `${timestamp}.${body}` e vai em `X-Webhook-Signature-V2` com `t=<epoch>,v1=<hex>`
// - identico ao que `winloss-webhook-dispatcher/retry.ts:1-14` emite e ao que
// `_shared/webhook-auth.ts` verifica na entrada. `X-Webhook-Signature` continua
// sendo o HMAC hex do corpo puro, para receptores antigos nao quebrarem.
//
// Receptor novo: recalcular `hmac_sha256(secret, timestamp + "." + corpo_cru)`,
// comparar em tempo constante com o `v1` do header, e recusar `t` fora de uma
// janela (o repo usa 5 minutos em `_shared/webhook-auth.ts`, MAX_SIGNATURE_AGE_MS).

export interface SignatureHeaders {
  'X-Webhook-Timestamp': string;
  'X-Webhook-Signature': string;
  'X-Webhook-Signature-V2': string;
}

async function hmacSha256Hex(secret: string, material: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(material));
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export function unixSeconds(nowMs: number = Date.now()): string {
  return Math.floor(nowMs / 1000).toString();
}

/** Cabecalhos de assinatura para um corpo ja serializado. */
export async function outgoingSignatureHeaders(
  secret: string,
  body: string,
  nowMs: number = Date.now()
): Promise<SignatureHeaders> {
  const ts = unixSeconds(nowMs);
  const [legado, v2] = await Promise.all([
    hmacSha256Hex(secret, body),
    hmacSha256Hex(secret, `${ts}.${body}`),
  ]);
  return {
    'X-Webhook-Timestamp': ts,
    'X-Webhook-Signature': legado,
    'X-Webhook-Signature-V2': `t=${ts},v1=${v2}`,
  };
}