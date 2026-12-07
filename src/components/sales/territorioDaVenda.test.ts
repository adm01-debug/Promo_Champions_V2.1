import { describe, it, expect } from 'vitest';
import {
  SEM_TERRITORIO,
  sugerirTerritorio,
  territorioParaGravar,
} from './territorioDaVenda';

const territorios = [
  { id: 't-caneca', name: 'Canecas' },
  { id: 't-brinde', name: 'Brindes Corporativos' },
  { id: 't-outros', name: 'Outros' },
];

describe('sugerirTerritorio', () => {
  it('casa pelo nome do produto', () => {
    expect(sugerirTerritorio(territorios, 'Canecas')).toBe('t-caneca');
  });

  it('ignora acento, caixa e espaco em volta', () => {
    expect(sugerirTerritorio(territorios, '  brindes corporativos ')).toBe('t-brinde');
  });

  it('cai para a categoria quando o produto nao casa', () => {
    expect(sugerirTerritorio(territorios, 'Caneta Metal', 'Outros')).toBe('t-outros');
  });

  it('nao inventa territorio quando nada casa', () => {
    expect(sugerirTerritorio(territorios, 'Mochila', 'Mochilas')).toBeUndefined();
  });

  it('nao quebra com lista vazia nem com campos vazios', () => {
    expect(sugerirTerritorio([], 'Canecas')).toBeUndefined();
    expect(sugerirTerritorio(territorios, '', '   ')).toBeUndefined();
    expect(sugerirTerritorio(territorios, null, undefined)).toBeUndefined();
  });
});

describe('territorioParaGravar', () => {
  it('manda undefined quando o usuario nao vinculou territorio', () => {
    expect(territorioParaGravar(SEM_TERRITORIO)).toBeUndefined();
    expect(territorioParaGravar('')).toBeUndefined();
    expect(territorioParaGravar(undefined)).toBeUndefined();
  });

  it('manda o id quando ha vinculo', () => {
    expect(territorioParaGravar('t-caneca')).toBe('t-caneca');
  });
});
