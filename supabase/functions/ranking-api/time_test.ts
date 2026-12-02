import { assertEquals } from 'jsr:@std/assert@1';
import { ehMembroDoTime, idsDoTime, montarMembros, papelNoTime } from './time.ts';

// A function consultava `team_members`, relação que nao existe no banco: toda
// rota de time respondia erro, inclusive as tres checagens de pertencimento
// que impedem vazamento de dado entre times. O modelo real e
// `teams.sdr_id` + `team_closers.closer_id`.

const SDR = 'sdr-1';
const C1 = 'closer-1';
const C2 = 'closer-2';

const pessoa = (id: string, name: string) => ({
  id,
  name,
  email: `${id}@exemplo.com`,
  avatar_url: null,
  score_total: 10,
});

Deno.test('ids do time: SDR primeiro, sem nulo e sem repeticao', () => {
  assertEquals(idsDoTime(SDR, [C1, C2]), [SDR, C1, C2]);
  assertEquals(idsDoTime(null, [C1, null, C1, undefined]), [C1]);
  assertEquals(idsDoTime(SDR, [SDR]), [SDR]);
  assertEquals(idsDoTime(null, []), []);
  assertEquals(idsDoTime('', ['']), []);
});

Deno.test('papel usa o vocabulario da function (sdr/closer/hybrid)', () => {
  assertEquals(papelNoTime(SDR, SDR, [C1]), 'sdr');
  assertEquals(papelNoTime(C1, SDR, [C1]), 'closer');
  assertEquals(papelNoTime(SDR, SDR, [SDR]), 'hybrid');
  assertEquals(papelNoTime('estranho', SDR, [C1]), null);
});

Deno.test('pertencimento: quem nao e do time nao passa', () => {
  // Esta e a checagem que protege `user/:id`, pontuacao por e-mail e addfield.
  assertEquals(ehMembroDoTime(C1, SDR, [C1, C2]), true);
  assertEquals(ehMembroDoTime(SDR, SDR, []), true);
  assertEquals(ehMembroDoTime('de-outro-time', SDR, [C1]), false);
  assertEquals(ehMembroDoTime(null, SDR, [C1]), false);
  assertEquals(ehMembroDoTime(undefined, SDR, [C1]), false);
  assertEquals(ehMembroDoTime('', SDR, [C1]), false);
  // Time sem ninguem nao deixa ninguem entrar.
  assertEquals(ehMembroDoTime(C1, null, []), false);
});

Deno.test('membros saem no formato que a rota devolvia, com o embed', () => {
  const membros = montarMembros(SDR, [C1], [pessoa(SDR, 'Ana'), pessoa(C1, 'Bruno')]);
  assertEquals(membros.length, 2);
  assertEquals(membros[0], {
    salesperson_id: SDR,
    role: 'sdr',
    salespeople: pessoa(SDR, 'Ana'),
  });
  assertEquals(membros[1].role, 'closer');
  assertEquals(membros[1].salespeople?.name, 'Bruno');
});

Deno.test('membro sem pessoa correspondente aparece com salespeople null', () => {
  const membros = montarMembros(SDR, [C1], [pessoa(SDR, 'Ana')]);
  assertEquals(membros.length, 2);
  assertEquals(membros[1].salesperson_id, C1);
  assertEquals(membros[1].salespeople, null);
});

Deno.test('time vazio devolve lista vazia, nao erro', () => {
  assertEquals(montarMembros(null, [], []), []);
});
