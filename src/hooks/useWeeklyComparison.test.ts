import { describe, expect, it } from 'vitest';

import { primeiroErroDeConsulta } from './useWeeklyComparison';

describe('primeiroErroDeConsulta', () => {
  it('devolve null quando nenhuma consulta falhou', () => {
    expect(primeiroErroDeConsulta([{ error: null }, { error: null }])).toBeNull();
  });

  it('devolve o primeiro erro encontrado', () => {
    const erro = { code: '42501', message: 'permission denied' };
    expect(
      primeiroErroDeConsulta([{ error: null }, { error: erro }, { error: {} }])
    ).toBe(erro);
  });

  it('devolve null com a lista vazia', () => {
    expect(primeiroErroDeConsulta([])).toBeNull();
  });
});
