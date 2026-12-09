import { describe, expect, it } from 'vitest';
import { mascararIp, rotuloBaseLegal, situacaoRetencao } from './visitorPrivacy';

const AGORA = new Date('2026-12-09T12:00:00.000Z');

describe('mascararIp', () => {
  it('esconde os dois últimos octetos de IPv4', () => {
    expect(mascararIp('203.0.113.45')).toBe('203.0.x.x');
  });

  it('esconde o fim de IPv6', () => {
    expect(mascararIp('2001:db8:85a3::8a2e:370:7334')).toBe('2001:db8:…');
  });

  it('nunca devolve o valor original quando o formato é estranho', () => {
    expect(mascararIp(null)).toBe('—');
    expect(mascararIp('')).toBe('—');
    expect(mascararIp('texto qualquer')).toBe('—');
    expect(mascararIp('999')).toBe('—');
  });
});

describe('rotuloBaseLegal', () => {
  it('traduz as bases conhecidas e preserva as desconhecidas', () => {
    expect(rotuloBaseLegal('legitimate_interest')).toBe('Legítimo interesse');
    expect(rotuloBaseLegal('consent')).toBe('Consentimento');
    expect(rotuloBaseLegal('outra')).toBe('outra');
    expect(rotuloBaseLegal(null)).toBe('Não informada');
  });
});

describe('situacaoRetencao', () => {
  it('marca vigente com dias restantes', () => {
    expect(
      situacaoRetencao('2026-12-19T12:00:00.000Z', 'legitimate_interest', AGORA)
    ).toEqual({
      tipo: 'vigente',
      dias: 10,
    });
  });

  it('marca expirado com dias de atraso', () => {
    expect(
      situacaoRetencao('2026-12-06T12:00:00.000Z', 'legitimate_interest', AGORA)
    ).toEqual({
      tipo: 'expirado',
      dias: 3,
    });
  });

  it('sem prazo: consentimento segue o consentimento, o resto é indefinido', () => {
    expect(situacaoRetencao(null, 'consent', AGORA)).toEqual({ tipo: 'consentimento' });
    expect(situacaoRetencao(null, 'legitimate_interest', AGORA)).toEqual({
      tipo: 'indefinida',
    });
    expect(situacaoRetencao('lixo', 'consent', AGORA)).toEqual({ tipo: 'indefinida' });
  });
});
