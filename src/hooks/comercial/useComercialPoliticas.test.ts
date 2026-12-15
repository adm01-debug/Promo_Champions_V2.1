import { describe, expect, it } from 'vitest';
import { OPERADORES, type PoliticaRegra } from './useComercialPoliticas';

/**
 * Espelho da decisão do banco (comercial_politica_escolher_regra): primeira
 * regra que casa, na ordem; regra padrão no fim. Se o front divergir, a tela
 * mostra uma regra que o servidor não aplica.
 */
function escolherRegra(regras: PoliticaRegra[], fatos: Record<string, number | string>) {
  const ordenadas = [...regras].sort((a, b) => a.ordem - b.ordem);
  for (let i = 0; i < ordenadas.length; i++) {
    const r = ordenadas[i];
    const casa = r.condicoes.every(c => {
      const valor = fatos[c.campo];
      if (valor === undefined) return false;
      const n = typeof valor === 'number' ? valor : Number.NaN;
      switch (c.op) {
        case 'igual':
          return String(valor).toLowerCase() === String(c.valor).toLowerCase();
        case 'diferente':
          return String(valor).toLowerCase() !== String(c.valor).toLowerCase();
        case 'maior':
          return n > Number(c.valor);
        case 'maior_igual':
          return n >= Number(c.valor);
        case 'menor':
          return n < Number(c.valor);
        case 'menor_igual':
          return n <= Number(c.valor);
        case 'entre':
          return n >= Number(c.de) && n <= Number(c.ate);
        case 'na_lista':
          return (c.valores ?? [])
            .map(v => v.toLowerCase())
            .includes(String(valor).toLowerCase());
        default:
          return false;
      }
    });
    if (casa) return { indice: i + 1, saidas: r.saidas };
  }
  return null;
}

const regrasBase: PoliticaRegra[] = [
  {
    ordem: 0,
    nome: 'Até 2999,99',
    condicoes: [{ campo: 'valor_venda', op: 'menor_igual', valor: '2999.99' }],
    saidas: { quem_paga: 'cliente' },
  },
  {
    ordem: 1,
    nome: '3000 a 4999',
    condicoes: [{ campo: 'valor_venda', op: 'entre', de: '3000', ate: '4999.99' }],
    saidas: { quem_paga: 'teto', teto_reais: 150 },
  },
  {
    ordem: 2,
    nome: 'A partir de 10000',
    condicoes: [{ campo: 'valor_venda', op: 'maior_igual', valor: '10000' }],
    saidas: { quem_paga: 'promo' },
  },
  { ordem: 99, nome: 'Padrão', condicoes: [], saidas: { quem_paga: 'a_combinar' } },
];

describe('política de frete — escolha da regra', () => {
  it('cliente paga até 2.999,99', () => {
    expect(escolherRegra(regrasBase, { valor_venda: 2999.99 })?.saidas.quem_paga).toBe(
      'cliente'
    );
  });

  it('Promo assume teto de 150 entre 3.000 e 4.999,99', () => {
    const r = escolherRegra(regrasBase, { valor_venda: 3500 });
    expect(r?.saidas.quem_paga).toBe('teto');
    expect(r?.saidas.teto_reais).toBe(150);
  });

  it('Promo paga a partir de 10.000', () => {
    expect(escolherRegra(regrasBase, { valor_venda: 10000 })?.saidas.quem_paga).toBe(
      'promo'
    );
  });

  it('cai na regra padrão quando nenhuma casa (5.000–9.999 sem regra)', () => {
    expect(escolherRegra(regrasBase, { valor_venda: 6000 })?.saidas.quem_paga).toBe(
      'a_combinar'
    );
  });

  it('condição sem dado no fato não casa (nunca assume zero)', () => {
    expect(escolherRegra(regrasBase, {})?.saidas.quem_paga).toBe('a_combinar');
  });

  it('operadores do editor cobrem os do banco', () => {
    expect(OPERADORES).toHaveLength(8);
  });
});
