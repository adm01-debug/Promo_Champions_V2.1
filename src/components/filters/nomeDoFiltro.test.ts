import { describe, expect, it } from 'vitest';
import { NOME_DO_FILTRO_MAX, novoNomeDoFiltro } from './nomeDoFiltro';

describe('novoNomeDoFiltro', () => {
  it('apara espaços e devolve o novo nome', () => {
    expect(novoNomeDoFiltro('  Grandes clientes ', 'Clientes')).toBe('Grandes clientes');
  });
  it('recusa vazio, igual ao atual e acima do limite', () => {
    expect(novoNomeDoFiltro('   ', 'Clientes')).toBeNull();
    expect(novoNomeDoFiltro(' Clientes ', 'Clientes')).toBeNull();
    expect(novoNomeDoFiltro('a'.repeat(NOME_DO_FILTRO_MAX + 1), 'Clientes')).toBeNull();
    expect(novoNomeDoFiltro('a'.repeat(NOME_DO_FILTRO_MAX), 'Clientes')).not.toBeNull();
  });
});
