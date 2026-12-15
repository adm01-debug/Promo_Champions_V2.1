import { describe, expect, it } from 'vitest';
import { buildCsv, detectCsvDelimiter, parseCsvText } from '@/lib/csv';

describe('parseCsvText', () => {
  it('mantém campo entre aspas com vírgula na coluna certa', () => {
    const { headers, rows } = parseCsvText('nome,email\n"Silva, João",joao@exemplo.com');

    expect(headers).toEqual(['nome', 'email']);
    expect(rows).toHaveLength(1);
    expect(rows[0].nome).toBe('Silva, João');
    expect(rows[0].email).toBe('joao@exemplo.com');
  });

  it('preserva campo vazio como string vazia', () => {
    const { rows } = parseCsvText('nome,email,telefone\nAna,,11999998888');

    expect(rows[0]).toEqual({ nome: 'Ana', email: '', telefone: '11999998888' });
  });

  it('linha com colunas a menos não desloca as seguintes', () => {
    const { rows } = parseCsvText(
      'nome,email,empresa\nAna,ana@exemplo.com\nBia,bia@exemplo.com,Promo'
    );

    expect(rows[0]).toEqual({ nome: 'Ana', email: 'ana@exemplo.com', empresa: '' });
    expect(rows[1]).toEqual({ nome: 'Bia', email: 'bia@exemplo.com', empresa: 'Promo' });
  });

  it('entrega e-mail inválido como veio (validação não é do leitor)', () => {
    const { rows } = parseCsvText('nome,email\nAna,ana-arroba-exemplo.com');

    expect(rows[0].email).toBe('ana-arroba-exemplo.com');
  });

  it('respeita cabeçalho com nomes e ordem diferentes', () => {
    const { headers, rows } = parseCsvText(
      'E-mail;Nome Completo;Fone\nana@exemplo.com;Ana Souza;1199999'
    );

    expect(headers).toEqual(['E-mail', 'Nome Completo', 'Fone']);
    expect(rows[0]).toEqual({
      'E-mail': 'ana@exemplo.com',
      'Nome Completo': 'Ana Souza',
      Fone: '1199999',
    });
  });

  it('usa ponto e vírgula quando é o separador, inclusive dentro de aspas', () => {
    const text = 'nome;empresa\n"Ana; Souza";"Promo; Brindes"';
    const { delimiter, rows } = parseCsvText(text);

    expect(delimiter).toBe(';');
    expect(rows[0]).toEqual({ nome: 'Ana; Souza', empresa: 'Promo; Brindes' });
  });

  it('não deixa aspas dentro do campo quebrarem o separador seguinte', () => {
    const { delimiter } = parseCsvText('nome;empresa\n"Ana, Souza";Promo');

    expect(delimiter).toBe(';');
  });

  it('aspas duplicadas viram uma aspa literal', () => {
    const { rows } = parseCsvText('nome,obs\nAna,"disse ""oi"" ontem"');

    expect(rows[0].obs).toBe('disse "oi" ontem');
  });

  it('quebra de linha dentro de aspas fica no campo', () => {
    const { rows } = parseCsvText('nome,obs\nAna,"linha 1\nlinha 2"\nBia,ok');

    expect(rows).toHaveLength(2);
    expect(rows[0].obs).toBe('linha 1\nlinha 2');
    expect(rows[1].nome).toBe('Bia');
  });

  it('aceita CRLF e BOM do Excel', () => {
    const { headers, rows } = parseCsvText('\ufeffnome,email\r\nAna,ana@exemplo.com\r\n');

    expect(headers).toEqual(['nome', 'email']);
    expect(rows).toEqual([{ nome: 'Ana', email: 'ana@exemplo.com' }]);
  });

  it('descarta linha em branco no fim do arquivo', () => {
    const { rows } = parseCsvText('nome\nAna\n\n');

    expect(rows).toHaveLength(1);
  });

  it('cabeçalho vazio ou repetido não perde coluna', () => {
    const { headers, rows } = parseCsvText('nome,,nome\nAna,1199999,Bia');

    expect(headers).toEqual(['nome', 'coluna_2', 'nome_2']);
    expect(rows[0]).toEqual({ nome: 'Ana', coluna_2: '1199999', nome_2: 'Bia' });
  });

  it('arquivo só com cabeçalho não produz linha', () => {
    const { headers, rows } = parseCsvText('nome,email');

    expect(headers).toEqual(['nome', 'email']);
    expect(rows).toEqual([]);
  });

  it('texto vazio devolve estrutura vazia', () => {
    expect(parseCsvText('')).toEqual({ headers: [], rows: [], delimiter: ',' });
  });
});

describe('detectCsvDelimiter', () => {
  it('escolhe a vírgula em empate, que é o formato do export do sistema', () => {
    expect(detectCsvDelimiter('nome')).toBe(',');
  });
});

describe('buildCsv + parseCsvText', () => {
  it('ida e volta preserva campo com separador e acento', () => {
    const csv = buildCsv(
      [{ nome: 'Ana; Souza', empresa: 'Promoção' }],
      [
        { header: 'nome', value: r => r.nome },
        { header: 'empresa', value: r => r.empresa },
      ]
    );

    const { headers, rows } = parseCsvText(csv);
    expect(headers).toEqual(['nome', 'empresa']);
    expect(rows).toEqual([{ nome: 'Ana; Souza', empresa: 'Promoção' }]);
  });
});
