/**
 * Decide se o cron pode mandar agora o e-mail de alertas de um destinatário,
 * respeitando a Frequência e o Horário preferido (fuso de São Paulo).
 *
 * Puro de propósito (sem Deno nem rede): testado pelo vitest.
 */
import { BUSINESS_TZ, toBusinessDate } from '../_shared/business-date.ts';

/** "Tempo real" não tem horário: só um intervalo mínimo entre dois e-mails. */
export const INTERVALO_MINIMO_TEMPO_REAL_MS = 4 * 60 * 60 * 1000;

// O último disparo do cron no dia é 23:57 ('2-59/5'): um horário preferido
// depois disso nunca seria alcançado.
const ULTIMO_MINUTO_ALCANCAVEL = 23 * 60 + 55;

const HORA_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "HH:MM" ou "HH:MM:SS" -> minutos desde a meia-noite. */
const emMinutos = (hora: string): number => {
  const [h, m] = hora.split(':');
  return Number(h) * 60 + Number(m);
};

export interface JanelaDeEnvio {
  frequencia: string;
  horarioPreferido: string;
  /** created_at do último envio aceito para este destinatário, se houver. */
  ultimoEnvio: string | null;
  agora: Date;
}

export function podeEnviarAlertas({
  frequencia,
  horarioPreferido,
  ultimoEnvio,
  agora,
}: JanelaDeEnvio): boolean {
  if (frequencia === 'realtime') {
    return (
      !ultimoEnvio ||
      agora.getTime() - Date.parse(ultimoEnvio) >= INTERVALO_MINIMO_TEMPO_REAL_MS
    );
  }

  const preferido = Math.min(emMinutos(horarioPreferido), ULTIMO_MINUTO_ALCANCAVEL);
  if (emMinutos(HORA_FMT.format(agora)) < preferido) return false;
  if (!ultimoEnvio) return true;

  // Conta dias de calendário, não horas: 7 x 24h escorregaria um disparo por semana.
  const dias =
    (Date.parse(toBusinessDate(agora)) - Date.parse(toBusinessDate(ultimoEnvio))) /
    86_400_000;
  return dias >= (frequencia === 'weekly' ? 7 : 1);
}
