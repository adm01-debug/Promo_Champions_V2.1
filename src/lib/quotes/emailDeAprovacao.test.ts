import { describe, expect, it } from 'vitest';
import {
  caminhoDaProva,
  codigoDoErroDeAprovacao,
  decodificarRfc2047,
  lerCabecalhosDoEml,
  mimeDaProva,
  sha256Hex,
  sugerirClassificacao,
  validarArquivoDeProva,
} from './emailDeAprovacao';

const EML = [
  'Return-Path: <compras@acme.com.br>',
  'Authentication-Results: mx.google.com;',
  '       dkim=pass header.i=@acme.com.br;',
  '       spf=pass smtp.mailfrom=compras@acme.com.br;',
  '       dmarc=pass (p=REJECT) header.from=acme.com.br',
  'From: =?UTF-8?Q?Jo=C3=A3o_Compras?= <Compras@ACME.com.br>',
  'To: vendedor@promobrindes.com.br',
  'Subject: =?UTF-8?B?UkU6IFN1YSBwcm9wb3N0YQ==?= COT-1 [ORC-COT-1]',
  'Date: Fri, 11 Dec 2026 14:30:00 -0300',
  'Message-ID: <CAF123@mail.acme.com.br>',
  'In-Reply-To: <proposta-1@promobrindes.com.br>',
  '',
  'Bom dia, aprovado! Pode seguir com a produção.',
  '',
  'Em qui., 10 de dez. de 2026, vendedor escreveu:',
  '> Segue a proposta. Não vamos aprovar sem desconto?',
].join('\r\n');

describe('lerCabecalhosDoEml', () => {
  it('extrai remetente, ids, assunto, data e autenticação do arquivo', () => {
    const c = lerCabecalhosDoEml(EML);
    expect(c.remetenteEmail).toBe('compras@acme.com.br');
    expect(c.remetenteNome).toBe('João Compras');
    expect(c.messageId).toBe('<CAF123@mail.acme.com.br>');
    expect(c.inReplyTo).toBe('<proposta-1@promobrindes.com.br>');
    expect(c.assunto).toBe('RE: Sua proposta COT-1 [ORC-COT-1]');
    expect(c.recebidoEm).toBe('2026-12-11T17:30:00.000Z');
    expect([c.dkim, c.spf, c.dmarc]).toEqual(['pass', 'pass', 'pass']);
    expect(c.corpo).toContain('aprovado');
  });

  it('arquivo sem cabeçalho útil devolve nulos, sem quebrar', () => {
    const c = lerCabecalhosDoEml('texto solto sem cabeçalho');
    expect(c.remetenteEmail).toBeNull();
    expect(c.recebidoEm).toBeNull();
  });

  it('decodifica RFC 2047 em base64 e quoted-printable', () => {
    expect(decodificarRfc2047('=?UTF-8?B?w4dvbXByYXM=?=')).toBe('Çompras');
    expect(decodificarRfc2047('=?iso-8859-1?Q?Jo=E3o?=')).toBe('João');
  });
});

describe('sugerirClassificacao', () => {
  it('olha só a resposta nova, não o histórico citado', () => {
    expect(sugerirClassificacao(lerCabecalhosDoEml(EML).corpo)).toBe('aprovacao');
  });
  it('recusa vence aprovação', () => {
    expect(sugerirClassificacao('Infelizmente não vamos aprovar agora.')).toBe('recusa');
  });
  it('pergunta vira dúvida; vazio fica indefinido', () => {
    expect(sugerirClassificacao('Seria possível entregar dia 20?')).toBe('duvida');
    expect(sugerirClassificacao('')).toBe('indefinida');
    expect(sugerirClassificacao('Obrigado pelo retorno.')).toBe('indefinida');
  });
});

describe('arquivo da prova', () => {
  it('aceita .eml/.msg/.pdf até 25 MB', () => {
    expect(validarArquivoDeProva({ name: 'resposta.EML', size: 10 })).toBeNull();
    expect(validarArquivoDeProva({ name: 'r.msg', size: 10 })).toBeNull();
    expect(validarArquivoDeProva({ name: 'r.pdf', size: 10 })).toBeNull();
    expect(validarArquivoDeProva({ name: 'print.png', size: 10 })).toMatch(/\.eml/);
    expect(validarArquivoDeProva({ name: 'r.eml', size: 0 })).toMatch(/vazio/);
    expect(validarArquivoDeProva({ name: 'r.eml', size: 26 * 1024 * 1024 })).toMatch(
      /25 MB/
    );
  });

  it('mime e caminho seguem o bucket (pasta = id do orçamento)', () => {
    expect(mimeDaProva('a.eml')).toBe('message/rfc822');
    expect(mimeDaProva('a.msg')).toBe('application/vnd.ms-outlook');
    expect(caminhoDaProva('q-1', 'abc', 'Resposta do Cliente (João).eml')).toBe(
      'q-1/abc-Resposta_do_Cliente_Joao_.eml'
    );
  });

  it('sha256 em hexadecimal', async () => {
    const bytes = new TextEncoder().encode('abc').buffer as ArrayBuffer;
    expect(await sha256Hex(bytes)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });
});

describe('codigoDoErroDeAprovacao', () => {
  it('lê o código entre colchetes da guarda/RPC', () => {
    expect(
      codigoDoErroDeAprovacao({
        message: '[FREE_EMAIL_NEEDS_OVERRIDE] E-mail gratuito (gmail.com)',
      })
    ).toBe('FREE_EMAIL_NEEDS_OVERRIDE');
    expect(codigoDoErroDeAprovacao({ message: 'x', code: '23505' })).toBe('DUPLICADA');
    expect(codigoDoErroDeAprovacao({ message: 'qualquer coisa' })).toBe('UNKNOWN');
  });
});
