import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHAVES_LOCAIS,
  EVENTO_DE_PREFERENCIA,
  aplicarPreferenciasLocais,
  emitirPreferenciaDaArena,
  lerPreferenciasLocais,
  normalizarModoDeVisao,
} from './racePreferences';

describe('racePreferences', () => {
  beforeEach(() => window.localStorage.clear());

  it('modo de visão inválido cai no padrão focus', () => {
    expect(normalizarModoDeVisao('analysis')).toBe('analysis');
    expect(normalizarModoDeVisao('xyz')).toBe('focus');
    expect(normalizarModoDeVisao(null)).toBe('focus');
  });

  it('lê o cache local com os mesmos defaults dos hooks', () => {
    expect(lerPreferenciasLocais(window.localStorage)).toEqual({
      view_mode: 'focus',
      calm_mode: false,
      audio_muted: false,
      tour_completed: false,
    });
    window.localStorage.setItem(CHAVES_LOCAIS.calm_mode, '1');
    window.localStorage.setItem(CHAVES_LOCAIS.view_mode, 'competitive');
    expect(lerPreferenciasLocais(window.localStorage)).toMatchObject({
      calm_mode: true,
      view_mode: 'competitive',
    });
  });

  it('aplica o banco no cache e devolve só o que mudou', () => {
    window.localStorage.setItem(CHAVES_LOCAIS.view_mode, 'focus');
    const mudou = aplicarPreferenciasLocais(window.localStorage, {
      view_mode: 'focus',
      calm_mode: true,
      audio_muted: true,
      tour_completed: false,
    });
    expect(mudou.map(m => m.chave).sort()).toEqual(
      [
        CHAVES_LOCAIS.audio_muted,
        CHAVES_LOCAIS.calm_mode,
        CHAVES_LOCAIS.tour_completed,
      ].sort()
    );
    expect(window.localStorage.getItem(CHAVES_LOCAIS.calm_mode)).toBe('1');
    expect(
      aplicarPreferenciasLocais(
        window.localStorage,
        lerPreferenciasLocais(window.localStorage)
      )
    ).toEqual([]);
  });

  it('emite o evento com a mudança parcial', () => {
    const ouvinte = vi.fn();
    window.addEventListener(EVENTO_DE_PREFERENCIA, ouvinte);
    emitirPreferenciaDaArena({ calm_mode: true });
    window.removeEventListener(EVENTO_DE_PREFERENCIA, ouvinte);
    expect((ouvinte.mock.calls[0]![0] as CustomEvent).detail).toEqual({
      calm_mode: true,
    });
  });
});
