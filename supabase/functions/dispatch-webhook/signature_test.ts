// Etapa 185 (A-108): a assinatura cobre o timestamp, entao um corpo capturado
// nao pode ser reexecutado com assinatura valida. Estes testes calculam o HMAC
// de forma independente, como um receptor faria.
import {
  assertEquals,
  assertNotEquals,
  assertMatch,
} from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { outgoingSignatureHeaders, unixSeconds } from './signature.ts';

const SECRET = 'segredo-de-teste-185';
const BODY = JSON.stringify({ event: 'sale.created', data: { id: 'abc' } });

async function hmacHex(secret: string, material: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(material));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const T0 = 1_767_000_000_000; // epoch fixo, em ms

Deno.test('formato do header v2 e t=<epoch>,v1=<hex>', async () => {
  const h = await outgoingSignatureHeaders(SECRET, BODY, T0);
  assertEquals(h['X-Webhook-Timestamp'], unixSeconds(T0));
  assertMatch(h['X-Webhook-Signature'], /^[a-f0-9]{64}$/);
  assertMatch(h['X-Webhook-Signature-V2'], /^t=\d+,v1=[a-f0-9]{64}$/);
});

Deno.test('v1 confere com o HMAC de `<ts>.<body>` calculado pelo receptor', async () => {
  const h = await outgoingSignatureHeaders(SECRET, BODY, T0);
  const esperado = `t=${unixSeconds(T0)},v1=${await hmacHex(SECRET, `${unixSeconds(T0)}.${BODY}`)}`;
  assertEquals(h['X-Webhook-Signature-V2'], esperado);
});

Deno.test('X-Webhook-Signature (legado) continua sendo o HMAC do corpo puro', async () => {
  const h = await outgoingSignatureHeaders(SECRET, BODY, T0);
  assertEquals(h['X-Webhook-Signature'], await hmacHex(SECRET, BODY));
});

Deno.test('mudar so o timestamp muda a assinatura v2', async () => {
  const a = await outgoingSignatureHeaders(SECRET, BODY, T0);
  const b = await outgoingSignatureHeaders(SECRET, BODY, T0 + 60_000);
  assertNotEquals(a['X-Webhook-Signature-V2'], b['X-Webhook-Signature-V2']);
  // o corpo nao mudou: o legado tem que continuar igual
  assertEquals(a['X-Webhook-Signature'], b['X-Webhook-Signature']);
});

Deno.test('segredo diferente produz assinatura diferente', async () => {
  const a = await outgoingSignatureHeaders(SECRET, BODY, T0);
  const b = await outgoingSignatureHeaders('outro-segredo', BODY, T0);
  assertNotEquals(a['X-Webhook-Signature-V2'], b['X-Webhook-Signature-V2']);
});