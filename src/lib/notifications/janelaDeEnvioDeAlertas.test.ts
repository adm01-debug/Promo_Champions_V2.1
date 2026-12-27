import { describe, expect, it } from 'vitest';
import { podeEnviarAlertas } from '../../../supabase/functions/send-alert-notifications/janela-de-envio';

// São Paulo é UTC-3: 08:00 em São Paulo = 11:00Z.
const decidir = (
  frequencia: string,
  agora: string,
  ultimoEnvio: string | null = null,
  horarioPreferido = '08:00:00'
) =>
  podeEnviarAlertas({
    frequencia,
    horarioPreferido,
    ultimoEnvio,
    agora: new Date(agora),
  });

describe('janela de envio do e-mail de alertas', () => {
  it('diário: espera o horário preferido no fuso de São Paulo', () => {
    expect(decidir('daily', '2026-12-21T10:57:00Z')).toBe(false); // 07:57 SP
    expect(decidir('daily', '2026-12-21T11:02:00Z')).toBe(true); // 08:02 SP
  });

  it('diário: não repete no mesmo dia e volta no dia seguinte', () => {
    const ultimo = '2026-12-21T11:02:00Z';
    expect(decidir('daily', '2026-12-21T11:07:00Z', ultimo)).toBe(false);
    expect(decidir('daily', '2026-12-22T02:57:00Z', ultimo)).toBe(false); // 23:57 SP
    expect(decidir('daily', '2026-12-22T10:57:00Z', ultimo)).toBe(false); // 07:57 SP
    expect(decidir('daily', '2026-12-22T11:02:00Z', ultimo)).toBe(true);
  });

  it('diário: usa o dia de São Paulo, não o de UTC, na virada', () => {
    // 22:02 SP do dia 21 já é dia 22 em UTC.
    const ultimo = '2026-12-22T01:02:00Z';
    expect(decidir('daily', '2026-12-22T01:07:00Z', ultimo, '22:00:00')).toBe(false);
    expect(decidir('daily', '2026-12-23T01:02:00Z', ultimo, '22:00:00')).toBe(true);
    // 00:02 SP: dia novo, mas antes do horário preferido.
    expect(decidir('daily', '2026-12-22T03:02:00Z', ultimo, '22:00:00')).toBe(false);
  });

  it('horário depois do último disparo do cron ainda é alcançado', () => {
    // 23:57 SP, último disparo do dia.
    expect(decidir('daily', '2026-12-22T02:57:00Z', null, '23:59:00')).toBe(true);
    expect(decidir('daily', '2026-12-22T02:52:00Z', null, '23:59:00')).toBe(false);
  });

  it('semanal: só depois de 7 dias de calendário, no horário preferido', () => {
    const ultimo = '2026-12-14T11:02:30Z';
    expect(decidir('weekly', '2026-12-20T15:00:00Z', ultimo)).toBe(false);
    expect(decidir('weekly', '2026-12-21T10:57:00Z', ultimo)).toBe(false);
    expect(decidir('weekly', '2026-12-21T11:02:00Z', ultimo)).toBe(true);
    expect(decidir('weekly', '2026-12-21T11:02:00Z')).toBe(true);
  });

  it('tempo real: ignora o horário e respeita intervalo de 4 horas', () => {
    const agora = '2026-12-21T06:00:00Z'; // 03:00 SP
    expect(decidir('realtime', agora)).toBe(true);
    expect(decidir('realtime', agora, '2026-12-21T02:05:00Z')).toBe(false);
    expect(decidir('realtime', agora, '2026-12-21T02:00:00Z')).toBe(true);
  });
});
