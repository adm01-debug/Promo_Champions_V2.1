import { assertEquals } from 'jsr:@std/assert@1';
import { fatorDeSuporte, TICKET_ABERTO } from './fator-suporte.ts';

// Este fator era `{ status: 'good', value: 'Normal' }` FIXO para toda conta, e
// a #847 o removeu por uma premissa errada (dizia que nao havia fonte de dado
// de suporte; support_tickets existe e ja e lida pela customer-success-360).
// Estes testes travam as duas regressoes: voltar a ser fixo, ou desaparecer.

Deno.test('ticket urgente aberto pinta o fator de vermelho e diz quantos', () => {
  assertEquals(fatorDeSuporte({ abertos: 3, urgentes: 1 }), {
    label: 'Suporte',
    status: 'bad',
    value: '3 abertos, 1 urgente',
  });
});

Deno.test('ticket aberto sem urgencia e atencao, nao vermelho', () => {
  assertEquals(fatorDeSuporte({ abertos: 2, urgentes: 0 }), {
    label: 'Suporte',
    status: 'warning',
    value: '2 abertos',
  });
});

Deno.test('zero ticket aberto e medicao, nao ausencia de dado', () => {
  assertEquals(fatorDeSuporte({ abertos: 0, urgentes: 0 }), {
    label: 'Suporte',
    status: 'good',
    value: 'Sem ticket aberto',
  });
});

Deno.test('concorda o singular', () => {
  assertEquals(fatorDeSuporte({ abertos: 1, urgentes: 0 }).value, '1 aberto');
  assertEquals(fatorDeSuporte({ abertos: 1, urgentes: 1 }).value, '1 aberto, 1 urgente');
});

Deno.test('o valor nunca e a constante "Normal" que estava no lugar', () => {
  const casos = [
    { abertos: 0, urgentes: 0 },
    { abertos: 1, urgentes: 0 },
    { abertos: 5, urgentes: 2 },
  ];
  for (const c of casos) {
    assertEquals(fatorDeSuporte(c).value === 'Normal', false);
  }
});

Deno.test('a regra de "aberto" e a mesma da customer-success-360', () => {
  // customer-success-360/index.ts:140 — status 'open' ou 'pending'.
  assertEquals(TICKET_ABERTO.includes('open'), true);
  assertEquals(TICKET_ABERTO.includes('pending'), true);
  assertEquals(TICKET_ABERTO.includes('resolved'), false);
  assertEquals(TICKET_ABERTO.includes('closed'), false);
});
