import {
  assertEquals,
  assertStringIncludes,
} from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  buildDispatchBody,
  isDispatched,
  mensagemDeErro,
  type WebhookOutboxRow,
} from './contract.ts';

const linha = (over: Partial<WebhookOutboxRow> = {}): WebhookOutboxRow => ({
  id: '11111111-1111-4111-8111-111111111111',
  event: 'deal.won',
  payload: { deal_id: 'abc', amount: 100 },
  attempts: 1,
  ...over,
});

Deno.test('buildDispatchBody usa o formato que a dispatch-webhook exige', () => {
  const body = buildDispatchBody(linha());
  assertEquals(body.event_type, 'deal.won');
  assertEquals(body.payload.deal_id, 'abc');
  assertEquals(body.payload.amount, 100);
});

Deno.test('event_type sai da coluna, nao do payload', () => {
  // Linha antiga, gravada antes de o payload carregar `event`.
  const body = buildDispatchBody(linha({ payload: { deal_id: 'abc' } }));
  assertEquals(body.event_type, 'deal.won');
  assertEquals(body.payload.event, 'deal.won');
});

Deno.test('coluna vence o payload quando os dois divergem', () => {
  const body = buildDispatchBody(
    linha({ event: 'deal.lost', payload: { event: 'deal.won', deal_id: 'abc' } }),
  );
  assertEquals(body.event_type, 'deal.lost');
  assertEquals(body.payload.event, 'deal.lost');
});

Deno.test('payload nulo nao derruba o corpo', () => {
  const body = buildDispatchBody(linha({ payload: null }));
  assertEquals(body.event_type, 'deal.won');
  assertEquals(body.payload, { event: 'deal.won' });
});

Deno.test('isDispatched aceita so 2xx', () => {
  assertEquals(isDispatched(200), true);
  assertEquals(isDispatched(202), true);
  assertEquals(isDispatched(299), true);
  assertEquals(isDispatched(300), false);
  assertEquals(isDispatched(400), false);
  assertEquals(isDispatched(401), false);
  assertEquals(isDispatched(500), false);
  assertEquals(isDispatched(503), false);
});

Deno.test('mensagemDeErro trunca corpo gigante do destino', () => {
  const erro = mensagemDeErro(502, 'x'.repeat(5000));
  assertStringIncludes(erro, 'HTTP 502');
  assertEquals(erro.length, 'HTTP 502: '.length + 300);
});

Deno.test('mensagemDeErro preserva corpo curto', () => {
  assertEquals(mensagemDeErro(503, 'indisponivel'), 'HTTP 503: indisponivel');
});
