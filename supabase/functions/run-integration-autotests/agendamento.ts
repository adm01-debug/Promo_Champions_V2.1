// Decisão de "está na hora de rodar?" — lógica pura, sem rede e sem banco,
// para poder ser testada no Vitest (src/lib/integracoes/autotestAgendamento.test.ts),
// no mesmo estilo de supabase/functions/schedule-optimal-send/owner-guard.ts.
//
// POR QUE EXISTE
// O pg_cron tem um intervalo fixo, mas o dono configura o intervalo na tela
// (/admin/conexoes -> "Intervalo de auto-teste", de 5 a 1440 minutos, gravado em
// public.integration_autotest_settings). O cron roda no piso dessa faixa
// (5 em 5 minutos) e é ESTA função que decide se o tick vira execução de
// verdade. Sem isso, o número que o dono digita não teria efeito nenhum.

/** Piso da faixa aceita pelo CHECK de integration_autotest_settings. */
export const INTERVALO_MINIMO_MINUTOS = 5;
/** Teto da faixa aceita pelo CHECK de integration_autotest_settings. */
export const INTERVALO_MAXIMO_MINUTOS = 1440;

/**
 * Tolerância para o jitter do agendador: um tick que chega poucos segundos
 * antes do intervalo cheio ainda conta como devido. Sem ela, um cron de 5 em 5
 * minutos atrasado em 1 s contra um intervalo de 5 min pularia metade dos
 * ciclos (roda, pula, roda, pula).
 */
const TOLERANCIA_MS = 30_000;

export interface EstadoDoAgendamento {
  /** `enabled` de integration_autotest_settings; `null` = linha ausente. */
  habilitado: boolean | null;
  /** `interval_minutes` de integration_autotest_settings. */
  intervaloMinutos: number | null;
  /** `started_at` do job mais recente em integration_autotest_jobs. */
  ultimaExecucao: Date | null;
  /** Relógio do tick atual. */
  agora: Date;
}

export type MotivoDeAdiamento =
  | 'configuracao_ausente'
  | 'auto_teste_desligado'
  | 'intervalo_nao_cumprido';

export type DecisaoDoAgendamento =
  | { devida: true; intervaloMinutos: number }
  | { devida: false; motivo: MotivoDeAdiamento; faltamMs?: number };

/** Mantém o intervalo dentro da faixa do CHECK mesmo se o banco trouxer lixo. */
export function normalizarIntervalo(valor: number | null | undefined): number | null {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.min(
    INTERVALO_MAXIMO_MINUTOS,
    Math.max(INTERVALO_MINIMO_MINUTOS, Math.trunc(valor))
  );
}

/**
 * Diz se este tick do cron deve virar uma execução do auto-teste.
 *
 * Regras, nesta ordem:
 *   1. sem linha de configuração -> não roda (nada a respeitar);
 *   2. `enabled = false` -> não roda (o dono desligou);
 *   3. nunca rodou -> roda (primeira execução);
 *   4. passou `interval_minutes` desde o último `started_at` -> roda.
 */
export function decidirExecucao(estado: EstadoDoAgendamento): DecisaoDoAgendamento {
  const intervaloMinutos = normalizarIntervalo(estado.intervaloMinutos);
  if (estado.habilitado === null || intervaloMinutos === null) {
    return { devida: false, motivo: 'configuracao_ausente' };
  }
  if (!estado.habilitado) {
    return { devida: false, motivo: 'auto_teste_desligado' };
  }
  if (!estado.ultimaExecucao) {
    return { devida: true, intervaloMinutos };
  }

  const decorridoMs = estado.agora.getTime() - estado.ultimaExecucao.getTime();
  const alvoMs = intervaloMinutos * 60_000;
  if (decorridoMs + TOLERANCIA_MS >= alvoMs) {
    return { devida: true, intervaloMinutos };
  }
  return {
    devida: false,
    motivo: 'intervalo_nao_cumprido',
    faltamMs: alvoMs - decorridoMs,
  };
}
