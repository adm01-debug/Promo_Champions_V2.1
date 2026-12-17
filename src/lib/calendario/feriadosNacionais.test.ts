import { describe, expect, it } from 'vitest';
import {
  domingoDePascoa,
  feriadosNacionaisDoAno,
} from '@/lib/calendario/feriadosNacionais';

/**
 * O seed de `calendario_feriado` (migration 20261230140000) é o gabarito: se o
 * cálculo divergir dele, a tela importaria datas diferentes das já gravadas e
 * duplicaria feriado no mesmo ano.
 */
const SEED: Record<number, Array<[string, string]>> = {
  2025: [
    ['2025-01-01', 'Confraternização Universal'],
    ['2025-03-03', 'Carnaval (segunda)'],
    ['2025-03-04', 'Carnaval (terça)'],
    ['2025-04-18', 'Sexta-feira Santa'],
    ['2025-04-21', 'Tiradentes'],
    ['2025-05-01', 'Dia do Trabalho'],
    ['2025-06-19', 'Corpus Christi'],
    ['2025-09-07', 'Independência'],
    ['2025-10-12', 'Nossa Senhora Aparecida'],
    ['2025-11-02', 'Finados'],
    ['2025-11-15', 'Proclamação da República'],
    ['2025-11-20', 'Consciência Negra'],
    ['2025-12-25', 'Natal'],
  ],
  2026: [
    ['2026-01-01', 'Confraternização Universal'],
    ['2026-02-16', 'Carnaval (segunda)'],
    ['2026-02-17', 'Carnaval (terça)'],
    ['2026-04-03', 'Sexta-feira Santa'],
    ['2026-04-21', 'Tiradentes'],
    ['2026-05-01', 'Dia do Trabalho'],
    ['2026-06-04', 'Corpus Christi'],
    ['2026-09-07', 'Independência'],
    ['2026-10-12', 'Nossa Senhora Aparecida'],
    ['2026-11-02', 'Finados'],
    ['2026-11-15', 'Proclamação da República'],
    ['2026-11-20', 'Consciência Negra'],
    ['2026-12-25', 'Natal'],
  ],
  2027: [
    ['2027-01-01', 'Confraternização Universal'],
    ['2027-02-08', 'Carnaval (segunda)'],
    ['2027-02-09', 'Carnaval (terça)'],
    ['2027-03-26', 'Sexta-feira Santa'],
    ['2027-04-21', 'Tiradentes'],
    ['2027-05-01', 'Dia do Trabalho'],
    ['2027-05-27', 'Corpus Christi'],
    ['2027-09-07', 'Independência'],
    ['2027-10-12', 'Nossa Senhora Aparecida'],
    ['2027-11-02', 'Finados'],
    ['2027-11-15', 'Proclamação da República'],
    ['2027-11-20', 'Consciência Negra'],
    ['2027-12-25', 'Natal'],
  ],
};

describe('feriadosNacionaisDoAno', () => {
  it.each([2025, 2026, 2027])('reproduz exatamente o seed do banco para %i', ano => {
    const seed = SEED[ano];
    if (!seed) throw new Error(`SEED sem o ano ${ano}`);
    const esperado = seed.map(([data, nome]) => ({ data, nome }));
    expect(feriadosNacionaisDoAno(ano)).toEqual(esperado);
  });

  it('entrega 13 feriados ordenados por data em anos ainda não semeados', () => {
    const lista = feriadosNacionaisDoAno(2028);
    expect(lista).toHaveLength(13);
    const datas = lista.map(f => f.data);
    expect([...datas].sort((a, b) => a.localeCompare(b))).toEqual(datas);
    expect(new Set(datas).size).toBe(13);
    expect(datas.every(d => d.startsWith('2028-'))).toBe(true);
  });

  it('recusa ano fora da faixa suportada', () => {
    expect(() => feriadosNacionaisDoAno(1899)).toThrow(RangeError);
    expect(() => feriadosNacionaisDoAno(2201)).toThrow(RangeError);
    expect(() => feriadosNacionaisDoAno(2026.5)).toThrow(RangeError);
  });
});

describe('domingoDePascoa', () => {
  it.each([
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2024, '2024-03-31'],
    [2030, '2030-04-21'],
  ])('calcula a Páscoa de %i', (ano, esperado) => {
    expect(domingoDePascoa(ano)).toBe(esperado);
  });
});
