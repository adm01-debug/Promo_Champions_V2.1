import { assertEquals } from 'jsr:@std/assert@1';
import {
  consolidar,
  forcasEBrechas,
  mediaIgnorandoNulo,
  notaDaSaude,
  notaDoSentimento,
  PESO,
  type Medidas,
} from './pontuacao.ts';

// A nota de coaching vinha com 50 (perguntas) e 60 (objecoes) fixos quando a
// analise nao existia — metade do peso da nota. Estes testes travam a
// regressao: sem medicao nao ha numero.

const vazio: Medidas = {
  talk: null,
  questions: null,
  objections: null,
  sentiment: null,
  moments: null,
};

Deno.test('sem nenhuma medicao nao existe nota', () => {
  const r = consolidar(vazio);
  assertEquals(r.overall, null);
  assertEquals(r.cobertura_do_peso, 0);
  assertEquals(r.medidas, []);
  assertEquals(r.nao_medidas.length, 5);
});

Deno.test('uma dimensao medida: a nota e ela, nao uma media com placeholder', () => {
  const r = consolidar({ ...vazio, talk: 80 });
  // Antes: 80*0.20 + 50*0.25 + 60*0.25 + 55*0.15 + 100*0.15 = 61 (inventado).
  assertEquals(r.overall, 80);
  assertEquals(r.medidas, ['talk']);
  assertEquals(r.cobertura_do_peso, 0.2);
});

Deno.test('duas dimensoes medidas renormalizam o peso', () => {
  // questions 0.25 e objections 0.25 → peso total 0.5
  const r = consolidar({ ...vazio, questions: 40, objections: 80 });
  assertEquals(r.overall, 60);
  assertEquals(r.cobertura_do_peso, 0.5);
  assertEquals(r.nao_medidas, ['talk', 'sentiment', 'moments']);
});

Deno.test('todas medidas: a nota e a media ponderada original', () => {
  const m: Medidas = { talk: 60, questions: 60, objections: 60, sentiment: 60, moments: 60 };
  assertEquals(consolidar(m).overall, 60);
  assertEquals(consolidar(m).cobertura_do_peso, 1);
});

Deno.test('a soma dos pesos continua 1', () => {
  const soma = Object.values(PESO).reduce((s, p) => s + p, 0);
  assertEquals(Math.round(soma * 100) / 100, 1);
});

Deno.test('zero medido e nota zero, nao ausencia de dado', () => {
  const r = consolidar({ ...vazio, moments: 0 });
  assertEquals(r.overall, 0);
  assertEquals(r.medidas, ['moments']);
});

Deno.test('NaN e Infinity nao contam como medicao', () => {
  assertEquals(consolidar({ ...vazio, talk: NaN }).overall, null);
  assertEquals(consolidar({ ...vazio, talk: Infinity }).overall, null);
});

Deno.test('health ausente ou desconhecido nao vira 50', () => {
  assertEquals(notaDaSaude(null), null);
  assertEquals(notaDaSaude(undefined), null);
  assertEquals(notaDaSaude(''), null);
  assertEquals(notaDaSaude('inventado'), null);
  assertEquals(notaDaSaude('good'), 70);
});

Deno.test('sentimento ausente nao vira neutro', () => {
  assertEquals(notaDoSentimento(null), null);
  assertEquals(notaDoSentimento(undefined), null);
  assertEquals(notaDoSentimento('neutral'), 55);
  assertEquals(notaDoSentimento('positive'), 80);
});

Deno.test('forca e brecha saem so do que foi medido', () => {
  const { forcas, brechas } = forcasEBrechas({ ...vazio, talk: 90, questions: 30 });
  assertEquals(forcas.map(f => f.key), ['talk', 'questions']);
  assertEquals(brechas.map(b => b.key), ['questions', 'talk']);
  // Nenhuma dimensao nao medida aparece como forca ou brecha do vendedor.
  assertEquals(
    [...forcas, ...brechas].every(d => d.key === 'talk' || d.key === 'questions'),
    true
  );
});

Deno.test('sem medicao nao ha forca nem brecha', () => {
  const { forcas, brechas } = forcasEBrechas(vazio);
  assertEquals(forcas, []);
  assertEquals(brechas, []);
});

Deno.test('media ignora nulo em vez de trata-lo como zero', () => {
  assertEquals(mediaIgnorandoNulo([80, null, 60]), 70);
  assertEquals(mediaIgnorandoNulo([null, undefined]), null);
  assertEquals(mediaIgnorandoNulo([]), null);
  // O calculo antigo fazia Number(null ?? 0) → 0 e puxava a media para baixo.
  assertEquals(mediaIgnorandoNulo([90, null]), 90);
});
