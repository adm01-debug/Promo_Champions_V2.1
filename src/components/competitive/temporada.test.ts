import { describe, expect, it } from 'vitest';

import { progressoDaTemporada } from './temporada';

const INICIO = '2026-01-01T00:00:00.000Z';
const FIM = '2026-01-11T00:00:00.000Z';

describe('progressoDaTemporada', () => {
  it('devolve a fracao decorrida entre inicio e fim', () => {
    expect(progressoDaTemporada(INICIO, FIM, new Date('2026-01-06T00:00:00.000Z'))).toBe(
      50
    );
  });

  it('devolve 0 antes do inicio da temporada', () => {
    expect(progressoDaTemporada(INICIO, FIM, new Date('2025-12-20T00:00:00.000Z'))).toBe(
      0
    );
  });

  it('devolve 100 depois do fim da temporada', () => {
    expect(progressoDaTemporada(INICIO, FIM, new Date('2026-02-01T00:00:00.000Z'))).toBe(
      100
    );
  });

  it('arredonda para o inteiro mais proximo', () => {
    expect(progressoDaTemporada(INICIO, FIM, new Date('2026-01-04T08:00:00.000Z'))).toBe(
      33
    );
  });

  it('devolve 0 quando o fim nao e posterior ao inicio', () => {
    expect(progressoDaTemporada(FIM, INICIO, new Date('2026-01-06T00:00:00.000Z'))).toBe(
      0
    );
  });

  it('devolve 0 quando alguma data e invalida', () => {
    expect(
      progressoDaTemporada('nao-e-data', FIM, new Date('2026-01-06T00:00:00.000Z'))
    ).toBe(0);
  });
});
