import { describe, expect, it } from 'vitest';
import {
  isValidImportEmail,
  isValidImportPhone,
  parseImportCsv,
  validateImportRecord,
} from './csvImportParser';

describe('parseImportCsv (etapa 129 / A-129)', () => {
  it('mantem as colunas quando o campo entre aspas contem o delimitador', () => {
    const csv =
      'nome,email,telefone,empresa\n"Acme, Ltda",contato@acme.com,(11) 98765-4321,"Acme, Ltda"';

    const { headers, rows } = parseImportCsv(csv);

    expect(headers).toEqual(['nome', 'email', 'telefone', 'empresa']);
    expect(rows).toHaveLength(1);
    // Antes o split por linha jogava "Ltda" em email e o telefone em empresa.
    expect(rows[0]).toEqual({
      nome: 'Acme, Ltda',
      email: 'contato@acme.com',
      telefone: '(11) 98765-4321',
      empresa: 'Acme, Ltda',
    });
  });

  it('detecta `;` como delimitador (CSV do Excel em portugues)', () => {
    const csv = 'nome;email;telefone\nAcme;contato@acme.com;11987654321';

    const { headers, rows } = parseImportCsv(csv);

    expect(headers).toEqual(['nome', 'email', 'telefone']);
    expect(rows[0]).toEqual({
      nome: 'Acme',
      email: 'contato@acme.com',
      telefone: '11987654321',
    });
  });

  it('ignora BOM, linhas vazias e espacos no cabecalho', () => {
    const csv = '\uFEFF nome , email \r\nAcme,contato@acme.com\r\n\r\n';

    const { headers, rows } = parseImportCsv(csv);

    expect(headers).toEqual(['nome', 'email']);
    expect(rows).toEqual([{ nome: 'Acme', email: 'contato@acme.com' }]);
  });

  it('mantem a coluna que veio sem cabecalho, em vez de descartar o dado', () => {
    const { headers, rows } = parseImportCsv(
      'nome,,telefone\nAcme,obs,(11) 98765-4321\n'
    );

    expect(headers).toEqual(['nome', 'coluna 2', 'telefone']);
    expect(rows[0]['coluna 2']).toBe('obs');
  });

  it('nao inventa registro quando o arquivo so tem cabecalho', () => {
    const { headers, rows } = parseImportCsv('nome,email');

    expect(headers).toEqual(['nome', 'email']);
    expect(rows).toEqual([]);
  });

  // Etapa 148: os dois casos de borda que faltavam no teste do caminho de importacao.
  it('preenche com vazio a coluna que a linha nao trouxe', () => {
    const csv = 'nome,email,telefone\nAcme,contato@acme.com';

    const { rows } = parseImportCsv(csv);

    expect(rows).toEqual([{ nome: 'Acme', email: 'contato@acme.com', telefone: '' }]);
  });

  it('ignora linha so com separadores', () => {
    const csv = 'nome,email\n,\nAcme,contato@acme.com';

    const { rows } = parseImportCsv(csv);

    expect(rows).toEqual([{ nome: 'Acme', email: 'contato@acme.com' }]);
  });

  // Etapa 148: arquivo de outra origem traz outros nomes de coluna. O parser
  // tem de entregar exatamente o cabecalho do arquivo, sem traduzir nem
  // deslocar -- quem mapeia para o cadastro e a tela de importacao.
  it('mantem o cabecalho do arquivo quando ele vem com outros nomes', () => {
    const csv = 'nome_completo;telefone\nAcme;11987654321';

    const { headers, rows } = parseImportCsv(csv);

    expect(headers).toEqual(['nome_completo', 'telefone']);
    expect(rows).toEqual([{ nome_completo: 'Acme', telefone: '11987654321' }]);
  });

  // Etapa 148: linha com colunas a menos nao pode deslocar nem inventar valor
  // nas colunas que faltaram -- telefone ausente vira vazio, nunca vira e-mail.
  it('preenche com vazio as colunas que a linha nao trouxe em registros seguintes', () => {
    const csv = 'nome,email,telefone\nAcme,contato@acme.com,11987654321\nBeta,';

    const { headers, rows } = parseImportCsv(csv);

    expect(headers).toEqual(['nome', 'email', 'telefone']);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({ nome: 'Beta', email: '', telefone: '' });
  });

  // Linha torta (virgula sem aspas ou coluna a mais): o excedente era cortado e o
  // cadastro entrava com nome ou empresa pela metade, sem aviso nenhum.
  it('recusa a linha com texto sobrando e devolve o numero do registro', () => {
    const csv = 'nome,empresa\nBeta,Beta SA\nAcme, Ltda,Acme';

    const { rows, linhasComSobra } = parseImportCsv(csv);

    expect(rows).toEqual([{ nome: 'Beta', empresa: 'Beta SA' }]);
    expect(linhasComSobra).toEqual([3]);
  });

  it('aceita sobra so de vazios (separadores no fim da linha)', () => {
    const { rows, linhasComSobra } = parseImportCsv(
      'nome;email\nAcme;contato@acme.com;; \n'
    );

    expect(rows).toEqual([{ nome: 'Acme', email: 'contato@acme.com' }]);
    expect(linhasComSobra).toEqual([]);
  });

  it('aceita arquivo de uma coluna, sem delimitador para detectar', () => {
    const { rows, linhasComSobra } = parseImportCsv('nome\nAcme\nBeta');

    expect(rows).toEqual([{ nome: 'Acme' }, { nome: 'Beta' }]);
    expect(linhasComSobra).toEqual([]);
  });
});

describe('validateImportRecord (etapa 129 / A-129)', () => {
  it('aceita contato valido e campo opcional vazio', () => {
    expect(
      validateImportRecord({ name: 'Acme', email: 'contato@acme.com', phone: '' })
    ).toEqual([]);
    expect(validateImportRecord({ name: 'Acme' })).toEqual([]);
  });

  it('recusa e-mail e telefone em formato invalido antes de gravar', () => {
    expect(validateImportRecord({ name: 'Acme', email: 'contato.acme.com' })).toEqual([
      'email invalido: contato.acme.com',
    ]);
    expect(validateImportRecord({ name: 'Acme', phone: '123' })).toEqual([
      'telefone invalido: 123',
    ]);
  });
});

describe('validadores de contato', () => {
  it('e-mail', () => {
    expect(isValidImportEmail(' contato@acme.com ')).toBe(true);
    expect(isValidImportEmail('contato@acme')).toBe(false);
    expect(isValidImportEmail('@acme.com')).toBe(false);
  });

  it('telefone aceita mascara e DDI entre 8 e 15 digitos', () => {
    expect(isValidImportPhone('(11) 98765-4321')).toBe(true);
    expect(isValidImportPhone('+55 11 98765-4321')).toBe(true);
    expect(isValidImportPhone('1234-5678')).toBe(true);
    expect(isValidImportPhone('123')).toBe(false);
    expect(isValidImportPhone('+55 (11) 98765-4321 ramal 222')).toBe(false);
  });
});
