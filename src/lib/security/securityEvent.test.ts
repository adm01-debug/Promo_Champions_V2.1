import { describe, expect, it } from 'vitest';
import {
  LIMITE_DESCRICAO_EVENTO,
  normalizarCodigoPais,
  normalizarEmail,
  validarEventoManual,
} from './securityEvent';

describe('validarEventoManual', () => {
  it('normaliza um evento válido', () => {
    const r = validarEventoManual({
      tipo: '  acesso_suspeito ',
      severidade: 'high',
      descricao: ' Login de país incomum ',
    });
    expect(r).toEqual({
      ok: true,
      evento: {
        tipo: 'acesso_suspeito',
        severidade: 'high',
        descricao: 'Login de país incomum',
      },
    });
  });

  it('reporta todos os campos inválidos de uma vez', () => {
    const r = validarEventoManual({ tipo: ' ', severidade: 'urgente', descricao: '' });
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(Object.keys(r.erros).sort()).toEqual(['descricao', 'severidade', 'tipo']);
  });

  it('respeita os limites de tamanho do banco', () => {
    const longo = validarEventoManual({
      tipo: 'x'.repeat(101),
      severidade: 'low',
      descricao: 'y'.repeat(LIMITE_DESCRICAO_EVENTO + 1),
    });
    expect(longo.ok).toBe(false);
    const limite = validarEventoManual({
      tipo: 'x'.repeat(100),
      severidade: 'critical',
      descricao: 'y'.repeat(LIMITE_DESCRICAO_EVENTO),
    });
    expect(limite.ok).toBe(true);
  });
});

describe('normalizarCodigoPais', () => {
  it('aceita ISO alfa-2 em qualquer caixa', () => {
    expect(normalizarCodigoPais(' ru ')).toBe('RU');
  });
  it('recusa o que não tem duas letras', () => {
    expect(normalizarCodigoPais('BRA')).toBeNull();
    expect(normalizarCodigoPais('1a')).toBeNull();
    expect(normalizarCodigoPais('')).toBeNull();
  });
});

describe('normalizarEmail', () => {
  it('normaliza e valida', () => {
    expect(normalizarEmail('  Ana@Promo.com ')).toBe('ana@promo.com');
    expect(normalizarEmail('sem-arroba')).toBeNull();
    expect(normalizarEmail('a@b')).toBeNull();
  });
});
