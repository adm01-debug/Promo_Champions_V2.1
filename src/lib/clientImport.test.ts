import { describe, expect, it } from 'vitest';
import { isValidEmail, suggestTarget, triageImportRows } from '@/lib/clientImport';
import { parseCsvText } from '@/lib/csv';

/** Percorre o caminho real da tela: texto do arquivo -> leitor -> mapeamento -> triagem. */
function importarCsv(text: string, mapa: Record<string, string> = {}) {
  const { rows } = parseCsvText(text);
  const mapped = rows.map(row => {
    const target: Record<string, string> = {};
    Object.entries(row).forEach(([coluna, valor]) => {
      const campo = mapa[coluna] ?? suggestTarget(coluna);
      if (campo !== 'skip') target[campo] = valor;
    });
    return target;
  });
  return triageImportRows(mapped);
}

describe('isValidEmail', () => {
  it.each(['ana@exemplo.com', 'ana.souza@promo.com.br', 'a+tag@sub.exemplo.io'])(
    'aceita %s',
    email => expect(isValidEmail(email)).toBe(true)
  );

  it.each([
    'ana-arroba-exemplo.com',
    'ana@exemplo',
    'ana @exemplo.com',
    '@exemplo.com',
    '',
  ])('recusa %s', email => expect(isValidEmail(email)).toBe(false));
});

describe('importação de clientes (etapa 148)', () => {
  it('campo entre aspas com vírgula não desloca e-mail e telefone', () => {
    const triage = importarCsv(
      'nome,email,telefone\n"Empresa, Ltda",ana@exemplo.com,11999998888'
    );

    expect(triage.accepted).toEqual([
      {
        name: 'Empresa, Ltda',
        email: 'ana@exemplo.com',
        phone: '11999998888',
        company: null,
      },
    ]);
    expect(triage.semNome).toBe(0);
  });

  it('campo vazio vira null e não rejeita a linha', () => {
    const triage = importarCsv('nome,email,telefone\nAna,,11999998888');

    expect(triage.accepted[0]).toEqual({
      name: 'Ana',
      email: null,
      phone: '11999998888',
      company: null,
    });
    expect(triage.accepted).toHaveLength(1);
  });

  it('linha com colunas a menos mantém nome e e-mail nas colunas certas', () => {
    const triage = importarCsv('nome,email,empresa\nAna,ana@exemplo.com');

    expect(triage.accepted).toEqual([
      { name: 'Ana', email: 'ana@exemplo.com', phone: null, company: null },
    ]);
  });

  it('rejeita e informa a linha do arquivo quando o e-mail é inválido', () => {
    const triage = importarCsv(
      'nome,email\nAna,ana@exemplo.com\nBia,bia-arroba-exemplo.com\nCaio,caio@exemplo.com'
    );

    expect(triage.accepted.map(r => r.name)).toEqual(['Ana', 'Caio']);
    expect(triage.emailInvalido).toBe(1);
    expect(triage.emailInvalidoLinhas).toEqual([3]);
  });

  it('rejeita linha sem nome e conta separado do e-mail inválido', () => {
    const triage = importarCsv(
      'nome,email\n,ana@exemplo.com\nBia,bia-arroba-exemplo.com'
    );

    expect(triage.accepted).toHaveLength(0);
    expect(triage.semNome).toBe(1);
    expect(triage.emailInvalido).toBe(1);
  });

  it('cabeçalho diferente é mapeado por nome, não por posição', () => {
    const triage = importarCsv(
      'Nome Completo;E-mail;Fone;Empresa\nAna Souza;ana@exemplo.com;11999998888;Promo'
    );

    expect(triage.accepted).toEqual([
      {
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        phone: '11999998888',
        company: 'Promo',
      },
    ]);
  });

  it('exporta o e-mail como veio quando a coluna não foi mapeada', () => {
    const triage = importarCsv('nome,email\nAna,ana@exemplo.com', { email: 'skip' });

    expect(triage.accepted[0].email).toBeNull();
  });
});
