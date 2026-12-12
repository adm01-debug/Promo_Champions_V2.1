import { describe, expect, it } from 'vitest';
import {
  detectDelimiter,
  isValidEmail,
  isValidPhone,
  parseClientCsv,
  triarClientes,
} from './csvImport';

describe('parseClientCsv', () => {
  it('mantém as colunas seguintes no lugar quando o nome tem vírgula entre aspas', () => {
    const { headers, rows, errors } = parseClientCsv(
      'name,email,phone,company\n"Empresa, Ltda",ana@promo.com.br,11999998888,Promo'
    );

    expect(headers).toEqual(['name', 'email', 'phone', 'company']);
    expect(rows).toEqual([
      {
        name: 'Empresa, Ltda',
        email: 'ana@promo.com.br',
        phone: '11999998888',
        company: 'Promo',
      },
    ]);
    expect(errors).toEqual([]);
  });

  it('lê aspas escapadas e quebra de linha dentro do campo', () => {
    const { rows } = parseClientCsv('name,company\n"A ""X"" Papelaria","Rua A,\n1000"');

    expect(rows[0].name).toBe('A "X" Papelaria');
    expect(rows[0].company).toBe('Rua A,\n1000');
  });

  it('preenche vazio e aponta a linha com colunas a menos', () => {
    const { rows, errors } = parseClientCsv('name,email,phone\nAna,ana@promo.com.br');

    expect(rows[0]).toEqual({ name: 'Ana', email: 'ana@promo.com.br', phone: '' });
    expect(errors).toEqual(['linha 2: 2 coluna(s), o cabeçalho tem 3']);
  });

  it('detecta ponto e vírgula e remove o BOM do cabeçalho', () => {
    const texto = '\uFEFFnome;e-mail\nAna;ana@promo.com.br';

    expect(detectDelimiter(texto)).toBe(';');
    const { headers, rows } = parseClientCsv(texto);
    expect(headers).toEqual(['nome', 'e-mail']);
    expect(rows[0]['e-mail']).toBe('ana@promo.com.br');
  });

  it('não perde coluna quando o cabeçalho repete o nome', () => {
    const { headers, rows } = parseClientCsv('name,phone,phone\nAna,11,22');

    expect(headers).toEqual(['name', 'phone', 'phone (2)']);
    expect(rows[0]).toEqual({ name: 'Ana', phone: '11', 'phone (2)': '22' });
  });

  it('ignora linhas vazias e aceita arquivo só com cabeçalho', () => {
    expect(parseClientCsv('name,email\n\n').rows).toEqual([]);
    expect(parseClientCsv('')).toEqual({ headers: [], rows: [], errors: [] });
  });
});

describe('validação de contato', () => {
  it('recusa e-mail inválido e aceita os comuns', () => {
    expect(isValidEmail('ana@promo.com.br')).toBe(true);
    expect(isValidEmail('ana@promo')).toBe(false);
    expect(isValidEmail('ana promo@x.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('exige telefone com 10 a 13 dígitos, com ou sem máscara', () => {
    expect(isValidPhone('(11) 99999-8888')).toBe(true);
    expect(isValidPhone('1133334444')).toBe(true);
    expect(isValidPhone('999')).toBe(false);
  });
});

describe('triarClientes', () => {
  it('separa sem nome, contato inválido e o que pode ser gravado', () => {
    const triagem = triarClientes([
      { name: 'Ana', email: 'ana@promo.com.br', phone: '11999998888' },
      { name: '', email: 'sem-nome@promo.com.br', phone: '11999998888' },
      { name: 'Beto', email: 'beto@promo', phone: '11999998888' },
      { name: 'Caio', email: '', phone: '123' },
      { name: 'Duda', email: '', phone: '' },
    ]);

    expect(triagem.aceitos.map(r => r.name)).toEqual(['Ana', 'Duda']);
    expect(triagem.semNome).toBe(1);
    expect(triagem.contatoInvalido).toBe(2);
  });
});
