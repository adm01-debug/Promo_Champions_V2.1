import { describe, expect, it } from 'vitest';
import {
  LIMITE_PADRAO_DE_REJEICAO,
  deveAlertarRejeicao,
  limiteDeRejeicaoValido,
  preferenciasEfetivas,
} from './sdrPerformanceSettingsHelpers';

describe('limiteDeRejeicaoValido', () => {
  it('aceita 1..100 e vírgula decimal', () => {
    expect(limiteDeRejeicaoValido('35')).toBe(35);
    expect(limiteDeRejeicaoValido('42,5')).toBe(42.5);
    expect(limiteDeRejeicaoValido(100)).toBe(100);
  });
  it('recusa fora da faixa e lixo', () => {
    expect(limiteDeRejeicaoValido('0')).toBeNull();
    expect(limiteDeRejeicaoValido(101)).toBeNull();
    expect(limiteDeRejeicaoValido('abc')).toBeNull();
    expect(limiteDeRejeicaoValido(null)).toBeNull();
  });
});

describe('preferenciasEfetivas', () => {
  it('banco vence o localStorage', () => {
    const r = preferenciasEfetivas(
      { rejection_rate_threshold: 55, outcome_mix_alert_enabled: false },
      '20'
    );
    expect(r).toEqual({ rejectionThreshold: 55, mixAlertEnabled: false });
  });
  it('sem linha no banco usa o valor antigo do localStorage, depois o padrão', () => {
    expect(preferenciasEfetivas(null, '25').rejectionThreshold).toBe(25);
    expect(preferenciasEfetivas(null, null)).toEqual({
      rejectionThreshold: LIMITE_PADRAO_DE_REJEICAO,
      mixAlertEnabled: true,
    });
  });
  it('com linha salva sem limite, ignora o localStorage', () => {
    const r = preferenciasEfetivas(
      { rejection_rate_threshold: null, outcome_mix_alert_enabled: true },
      '25'
    );
    expect(r.rejectionThreshold).toBe(LIMITE_PADRAO_DE_REJEICAO);
  });
});

describe('deveAlertarRejeicao', () => {
  const prefs = { rejectionThreshold: 40, mixAlertEnabled: true };
  it('alerta só acima do limite e com a opção ligada', () => {
    expect(deveAlertarRejeicao(41, prefs)).toBe(true);
    expect(deveAlertarRejeicao(40, prefs)).toBe(false);
    expect(deveAlertarRejeicao(90, { ...prefs, mixAlertEnabled: false })).toBe(false);
  });
});
