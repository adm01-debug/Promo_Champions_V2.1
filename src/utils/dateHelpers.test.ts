import { describe, it, expect } from 'vitest';
import { getLocalISODate } from './dateHelpers';

// Instantes explicitos com offset de Brasilia: o resultado nao depende do fuso
// da maquina que roda o teste (etapa 064).
describe('getLocalISODate', () => {
  it('formata data no formato YYYY-MM-DD', () => {
    expect(getLocalISODate(new Date('2026-04-15T12:00:00-03:00'))).toBe('2026-04-15');
  });

  it('usa Date.now() como default', () => {
    expect(getLocalISODate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('mês/dia com zero-pad', () => {
    expect(getLocalISODate(new Date('2026-01-01T10:00:00-03:00'))).toBe('2026-01-01');
    expect(getLocalISODate(new Date('2026-12-09T10:00:00-03:00'))).toBe('2026-12-09');
  });

  it('venda das 22h de 31/10 fica em outubro, como nas edge functions', () => {
    expect(getLocalISODate(new Date('2026-10-31T22:00:00-03:00'))).toBe('2026-10-31');
    expect(getLocalISODate(new Date('2026-11-01T02:00:00-03:00'))).toBe('2026-11-01');
  });
});
