import { describe, it, expect } from 'vitest';
import {
  SEM_TERRITORIO,
  sugerirTerritorio,
  territorioParaGravar,
  territorioAposTrocarProduto,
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

describe('territorioAposTrocarProduto', () => {
  it('aplica a sugestao quando nada foi escolhido', () => {
    expect(territorioAposTrocarProduto(SEM_TERRITORIO, undefined, 't-caneca')).toBe(
      't-caneca'
    );
    expect(territorioAposTrocarProduto(undefined, undefined, 't-caneca')).toBe(
      't-caneca'
    );
  });

  it('troca a sugestao antiga pela nova', () => {
    expect(territorioAposTrocarProduto('t-caneca', 't-caneca', 't-caneta')).toBe(
      't-caneta'
    );
  });

  it('limpa o territorio sugerido quando o novo produto nao casa com nenhum', () => {
    expect(territorioAposTrocarProduto('t-caneca', 't-caneca', undefined)).toBe(
      SEM_TERRITORIO
    );
  });

  it('respeita a escolha manual do vendedor', () => {
    expect(territorioAposTrocarProduto('t-outros', 't-caneca', 't-caneta')).toBe(
      't-outros'
    );
    expect(territorioAposTrocarProduto('t-outros', 't-caneca', undefined)).toBe(
      't-outros'
    );
  });
});
