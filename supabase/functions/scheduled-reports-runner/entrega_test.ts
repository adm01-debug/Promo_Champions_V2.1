import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  assuntoDoEmail,
  corpoDoEmail,
  destinatariosValidos,
  erroDaEntrega,
  escaparHtml,
  statusDaExecucao,
} from './entrega.ts';

const dados = {
  nomeDoAgendamento: 'Pipeline semanal',
  formato: 'csv',
  linhas: 42,
  url: 'https://exemplo.test/arquivo.csv?token=abc',
  diasDeValidade: 7,
};

Deno.test('destinatarios: recusa o que nao e e-mail e nao repete', () => {
  assertEquals(
    destinatariosValidos([
      'Ana@Empresa.com',
      'ana@empresa.com',
      '  bruno@empresa.com  ',
      'sem-arroba',
      'sem@dominio',
      '',
      '   ',
      null,
      42,
      'com espaco@empresa.com',
    ]).sort(),
    ['ana@empresa.com', 'bruno@empresa.com'],
  );
});

Deno.test('destinatarios: campo ausente ou fora de formato devolve vazio', () => {
  assertEquals(destinatariosValidos(undefined), []);
  assertEquals(destinatariosValidos(null), []);
  assertEquals(destinatariosValidos('ana@empresa.com'), []);
  assertEquals(destinatariosValidos([]), []);
});

Deno.test('assunto traz o nome e a contagem, com plural certo', () => {
  assertEquals(assuntoDoEmail(dados), 'Relatório "Pipeline semanal" — 42 linhas');
  assertEquals(
    assuntoDoEmail({ ...dados, linhas: 1 }),
    'Relatório "Pipeline semanal" — 1 linha',
  );
  assertEquals(
    assuntoDoEmail({ ...dados, linhas: 0 }),
    'Relatório "Pipeline semanal" — 0 linhas',
  );
});

Deno.test('corpo traz o link e diz a validade', () => {
  const html = corpoDoEmail(dados);
  assert(html.includes('https://exemplo.test/arquivo.csv?token=abc'));
  assert(html.includes('7 dias'));
  assert(html.includes('CSV'));
  assert(html.includes('42 linhas'));
});

Deno.test('nome de agendamento nao injeta HTML no e-mail', () => {
  const html = corpoDoEmail({
    ...dados,
    nomeDoAgendamento: '<script>alert(1)</script>',
  });
  assert(!html.includes('<script>'));
  assert(html.includes('&lt;script&gt;'));
});

Deno.test('escaparHtml cobre os cinco caracteres', () => {
  assertEquals(escaparHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
});

Deno.test('status: sem destinatario, gerar o arquivo e o trabalho', () => {
  assertEquals(statusDaExecucao(0, { enviados: 0, falhas: [] }), 'success');
});

Deno.test('status: com destinatario e nenhum envio, a execucao falhou', () => {
  assertEquals(
    statusDaExecucao(2, {
      enviados: 0,
      falhas: [
        { para: 'a@x.com', motivo: 'recusado' },
        { para: 'b@x.com', motivo: 'recusado' },
      ],
    }),
    'failed',
  );
});

Deno.test('status: entrega parcial e sucesso com erro registrado', () => {
  const r = { enviados: 1, falhas: [{ para: 'b@x.com', motivo: 'recusado' }] };
  assertEquals(statusDaExecucao(2, r), 'success');
  assertEquals(erroDaEntrega(r), 'Falha ao enviar para 1 destinatário(s) — b@x.com: recusado');
});

Deno.test('erro de entrega e nulo quando tudo saiu', () => {
  assertEquals(erroDaEntrega({ enviados: 3, falhas: [] }), null);
});

Deno.test('erro de entrega resume quando passa de cinco falhas', () => {
  const falhas = Array.from({ length: 8 }, (_, i) => ({
    para: `p${i}@x.com`,
    motivo: 'recusado',
  }));
  const msg = erroDaEntrega({ enviados: 0, falhas })!;
  assert(msg.includes('8 destinatário(s)'));
  assert(msg.includes('(+3)'));
  assert(!msg.includes('p5@x.com'));
});
