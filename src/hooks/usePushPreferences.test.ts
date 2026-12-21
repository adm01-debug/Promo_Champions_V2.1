import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PUSH_DEFAULTS,
  isPushSuppressed,
  sanitizePushPreferences,
  sendLocalPushNotification,
  type PushPreferences,
} from './usePushPreferences';

const at = (hh: number, mm = 0) => new Date(2026, 0, 15, hh, mm, 0, 0);

describe('sanitizePushPreferences', () => {
  it('devolve os padrões quando nada foi gravado', () => {
    expect(sanitizePushPreferences(undefined)).toEqual(PUSH_DEFAULTS);
    expect(sanitizePushPreferences({})).toEqual(PUSH_DEFAULTS);
  });

  it('preserva escolhas válidas e descarta lixo', () => {
    const result = sanitizePushPreferences({
      categories: { milestones: false, streaks: 'nao' },
      quietHoursEnabled: true,
      quietHoursStart: '25:00',
      quietHoursEnd: '06:30',
    });
    expect(result.categories.milestones).toBe(false);
    expect(result.categories.streaks).toBe(true);
    expect(result.quietHoursEnabled).toBe(true);
    expect(result.quietHoursStart).toBe(PUSH_DEFAULTS.quietHoursStart);
    expect(result.quietHoursEnd).toBe('06:30');
  });
});

describe('isPushSuppressed', () => {
  it('respeita categoria desligada sem afetar as demais', () => {
    const prefs = {
      ...PUSH_DEFAULTS,
      categories: { ...PUSH_DEFAULTS.categories, sdr_alerts: false },
    };
    expect(isPushSuppressed(prefs, 'sdr_alerts', at(12))).toBe(true);
    expect(isPushSuppressed(prefs, 'streaks', at(12))).toBe(false);
    expect(isPushSuppressed(prefs, undefined, at(12))).toBe(false);
  });

  it('trata janela que cruza a meia-noite como intervalo contínuo', () => {
    const prefs = {
      ...PUSH_DEFAULTS,
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    };
    expect(isPushSuppressed(prefs, undefined, at(23))).toBe(true);
    expect(isPushSuppressed(prefs, undefined, at(6, 59))).toBe(true);
    expect(isPushSuppressed(prefs, undefined, at(7))).toBe(false);
    expect(isPushSuppressed(prefs, undefined, at(15))).toBe(false);
  });

  it('não suprime quando o silêncio está desligado', () => {
    const prefs = {
      ...PUSH_DEFAULTS,
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    };
    expect(isPushSuppressed(prefs, undefined, at(23))).toBe(false);
  });
});

describe('sendLocalPushNotification', () => {
  const STORAGE_KEY = 'champions.push-preferences';
  let exibidas: Array<{ title: string; options?: NotificationOptions }> = [];

  class NotificationFake {
    static permission: NotificationPermission = 'granted';
    static requestPermission = () => Promise.resolve<NotificationPermission>('granted');
    constructor(title: string, options?: NotificationOptions) {
      exibidas.push({ title, options });
    }
  }

  /** Grava o mesmo envelope que o useSyncedSetting mantém em localStorage. */
  const gravarPreferencias = (patch: Partial<PushPreferences>) => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        settings: { ...PUSH_DEFAULTS, ...patch },
        updatedAt: '2026-01-15T00:00:00.000Z',
      })
    );
  };

  beforeEach(() => {
    exibidas = [];
    window.localStorage.clear();
    NotificationFake.permission = 'granted';
    vi.stubGlobal('Notification', NotificationFake);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('exibe a notificação quando a categoria está ligada e fora do silêncio', () => {
    gravarPreferencias({});
    expect(
      sendLocalPushNotification(
        'milestones',
        '🎉 Meta Batida!',
        { body: 'parabéns' },
        at(12)
      )
    ).toBe(true);
    expect(exibidas).toHaveLength(1);
    expect(exibidas[0]?.title).toBe('🎉 Meta Batida!');
    expect(exibidas[0]?.options?.body).toBe('parabéns');
  });

  it('não exibe push de categoria desligada, sem afetar as demais', () => {
    gravarPreferencias({
      categories: { ...PUSH_DEFAULTS.categories, streaks: false },
    });
    expect(sendLocalPushNotification('streaks', '🔥 Sequência', undefined, at(12))).toBe(
      false
    );
    expect(sendLocalPushNotification('milestones', '🎉 Meta', undefined, at(12))).toBe(
      true
    );
    expect(exibidas.map(n => n.title)).toEqual(['🎉 Meta']);
  });

  it('não exibe push dentro do horário de silêncio', () => {
    gravarPreferencias({
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    });
    expect(sendLocalPushNotification('sdr_alerts', 'Alerta SDR', undefined, at(23))).toBe(
      false
    );
    expect(
      sendLocalPushNotification('sdr_alerts', 'Alerta SDR', undefined, at(6, 59))
    ).toBe(false);
    expect(sendLocalPushNotification('sdr_alerts', 'Alerta SDR', undefined, at(12))).toBe(
      true
    );
    expect(exibidas).toHaveLength(1);
  });

  it('não exibe nada sem permissão concedida', () => {
    gravarPreferencias({});
    NotificationFake.permission = 'denied';
    expect(sendLocalPushNotification('security', 'Alerta', undefined, at(12))).toBe(
      false
    );
    expect(exibidas).toHaveLength(0);
  });
});
