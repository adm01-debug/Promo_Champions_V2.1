import { assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { recommendedAction } from './recommended-action.ts';

// A acao recomendada era `const action = 'Manter cadência regular'` — a MESMA
// frase para toda conta do sistema, exibida na tela sob o titulo "Plano de
// Recuperacao IA". Estes testes travam a regressao: cada frase cita os numeros
// medidos da conta, e conta em risco nunca recebe a frase de conta saudavel.

Deno.test('conta critica pede contato imediato e cita os dois numeros', () => {
  const frase = recommendedAction({
    churnRisk: 'critical',
    daysSince: 120,
    score: 22,
    expansionPotential: 0,
  });
  assertStringIncludes(frase, 'Contato imediato');
  assertStringIncludes(frase, '120 dias');
  assertStringIncludes(frase, '22/100');
});

Deno.test('conta de risco alto pede ligacao na semana, com os dias', () => {
  const frase = recommendedAction({
    churnRisk: 'high',
    daysSince: 65,
    score: 45,
    expansionPotential: 0,
  });
  assertStringIncludes(frase, 'Ligar esta semana');
  assertStringIncludes(frase, '65 dias');
  assertStringIncludes(frase, '45/100');
});

Deno.test('conta de risco medio pede agendar contato', () => {
  const frase = recommendedAction({
    churnRisk: 'medium',
    daysSince: 40,
    score: 60,
    expansionPotential: 10,
  });
  assertStringIncludes(frase, 'Agendar contato');
  assertStringIncludes(frase, '40 dias');
});

Deno.test('conta saudavel com potencial alto sugere expansao', () => {
  const frase = recommendedAction({
    churnRisk: 'low',
    daysSince: 3,
    score: 92,
    expansionPotential: 85,
  });
  assertStringIncludes(frase, 'avaliar expansão');
  assertStringIncludes(frase, '3 dias');
});

Deno.test('conta saudavel sem potencial alto mantem cadencia, mas com o numero', () => {
  const frase = recommendedAction({
    churnRisk: 'low',
    daysSince: 5,
    score: 80,
    expansionPotential: 20,
  });
  assertStringIncludes(frase, 'Manter cadência regular');
  assertStringIncludes(frase, '5 dias');
});

Deno.test('concorda o singular de dia', () => {
  const frase = recommendedAction({
    churnRisk: 'low',
    daysSince: 1,
    score: 80,
    expansionPotential: 10,
  });
  assertStringIncludes(frase, '1 dia');
  assertEquals(frase.includes('1 dias'), false);
});

Deno.test('nenhum par de riscos diferentes recebe a mesma frase', () => {
  const base = { daysSince: 50, score: 50, expansionPotential: 90 };
  const frases = (['critical', 'high', 'medium', 'low'] as const).map(churnRisk =>
    recommendedAction({ ...base, churnRisk })
  );
  assertEquals(new Set(frases).size, frases.length);
});
