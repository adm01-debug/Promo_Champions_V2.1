import { describe, expect, it } from 'vitest';
import { formatarScore, percentualDeJanelas, tomDoScore } from './resumoSentimento';

describe('tomDoScore', () => {
  it('classifica pelos limiares', () => {
    expect(tomDoScore(0.4)).toBe('positivo');
    expect(tomDoScore(0.15)).toBe('positivo');
    expect(tomDoScore(0.14)).toBe('neutro');
    expect(tomDoScore(-0.14)).toBe('neutro');
    expect(tomDoScore(-0.15)).toBe('negativo');
    expect(tomDoScore(-0.9)).toBe('negativo');
  });
  it('sem valor é sem_dados', () => {
    expect(tomDoScore(null)).toBe('sem_dados');
    expect(tomDoScore(undefined)).toBe('sem_dados');
    expect(tomDoScore(Number.NaN)).toBe('sem_dados');
  });
});

describe('formatarScore', () => {
  it('põe sinal nos positivos e traço quando não há valor', () => {
    expect(formatarScore(0.456)).toBe('+0.46');
    expect(formatarScore(-0.2)).toBe('-0.20');
    expect(formatarScore(0)).toBe('0.00');
    expect(formatarScore(null)).toBe('—');
  });
});

describe('percentualDeJanelas', () => {
  it('arredonda e protege divisão por zero', () => {
    expect(percentualDeJanelas(1, 3)).toBe(33);
    expect(percentualDeJanelas(3, 3)).toBe(100);
    expect(percentualDeJanelas(2, 0)).toBe(0);
    expect(percentualDeJanelas(null, null)).toBe(0);
  });
});
