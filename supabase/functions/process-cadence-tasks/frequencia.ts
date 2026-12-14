/**
 * Regras de frequência de contato do vendedor (`salesperson_preferences.contact_rules`).
 *
 * A tela Cadências > Regras de Frequência salva o campo desde sempre, mas o motor
 * de envio nunca leu: o vendedor configurava janela silenciosa, teto diário e
 * intervalo mínimo e nada disso valia. Este módulo concentra a decisão pura —
 * quem chama informa a hora local, quantas mensagens já saíram hoje e quando foi
 * o último envio ao mesmo contato.
 *
 * Fuso: America/Sao_Paulo é UTC-3 o ano inteiro desde 2019 (sem horário de verão).
 */

export interface RegrasDeContato {
  /** Início da janela silenciosa, "HH:mm" na hora local do vendedor. */
  quiet_hours_start: string;
  /** Fim da janela silenciosa, "HH:mm" na hora local do vendedor. */
  quiet_hours_end: string;
  /** Teto de mensagens (e-mail + WhatsApp) por dia por vendedor. */
  max_messages_per_day: number;
  /** Intervalo mínimo, em minutos, entre dois envios ao mesmo contato. */
  min_interval_minutes: number;
}

/** Espelha o DEFAULT da coluna `contact_rules` (quiet 20:00-08:00, 3 mensagens). */
export const REGRAS_PADRAO: RegrasDeContato = {
  quiet_hours_start: "20:00",
  quiet_hours_end: "08:00",
  max_messages_per_day: 3,
  min_interval_minutes: 240,
};

export type MotivoDeBloqueio = "quiet_hours" | "limite_do_dia" | "intervalo_minimo";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "HH:mm" -> minutos desde a meia-noite (null se fora do formato). */
export function minutosDoDia(hhmm: string): number | null {
  if (!TIME_RE.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Hora local (UTC-3) de um instante. */
export function horaLocalEmSaoPaulo(agora: Date): string {
  const minutos = (agora.getUTCHours() * 60 + agora.getUTCMinutes() - 180 + 1440) % 1440;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Início do dia local (UTC-3) como instante UTC — referência do teto diário. */
export function inicioDoDiaLocal(agora: Date): Date {
  const minutosLocais = (agora.getUTCHours() * 60 + agora.getUTCMinutes() - 180 + 1440) % 1440;
  const inicio = new Date(agora.getTime() - minutosLocais * 60_000);
  inicio.setUTCSeconds(0, 0);
  return inicio;
}

/**
 * Janela silenciosa. Aceita janela que cruza a meia-noite (20:00 -> 08:00),
 * que é o padrão. Janela degenerada (início == fim) é tratada como inexistente.
 */
export function dentroDaJanelaSilenciosa(
  horaLocal: string,
  inicio: string,
  fim: string,
): boolean {
  const agora = minutosDoDia(horaLocal);
  const de = minutosDoDia(inicio);
  const ate = minutosDoDia(fim);
  if (agora === null || de === null || ate === null || de === ate) return false;
  return de < ate ? agora >= de && agora < ate : agora >= de || agora < ate;
}

/** Converte o jsonb salvo em regras utilizáveis, caindo no padrão campo a campo. */
export function lerRegras(raw: unknown): RegrasDeContato {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const quiet = obj.quiet_hours && typeof obj.quiet_hours === "object"
    ? (obj.quiet_hours as Record<string, unknown>)
    : {};
  const tempo = (v: unknown, padrao: string) =>
    typeof v === "string" && TIME_RE.test(v) ? v : padrao;
  const inteiro = (v: unknown, padrao: number) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : padrao;
  return {
    quiet_hours_start: tempo(quiet.start, REGRAS_PADRAO.quiet_hours_start),
    quiet_hours_end: tempo(quiet.end, REGRAS_PADRAO.quiet_hours_end),
    max_messages_per_day: inteiro(obj.max_messages_per_day, REGRAS_PADRAO.max_messages_per_day),
    min_interval_minutes: inteiro(obj.min_interval_minutes, REGRAS_PADRAO.min_interval_minutes),
  };
}

export interface ContextoDeEnvio {
  regras: RegrasDeContato;
  /** Hora local do vendedor, "HH:mm". */
  horaLocal: string;
  /** Mensagens (e-mail + WhatsApp) já enviadas hoje por este vendedor. */
  mensagensHoje: number;
  /** Minutos desde o último envio a este mesmo contato (null = nunca). */
  minutosDesdeUltimoEnvio: number | null;
}

/** Primeiro motivo que impede o envio agora, ou null se pode enviar. */
export function motivoParaNaoEnviar(ctx: ContextoDeEnvio): MotivoDeBloqueio | null {
  // Tetos em zero significam "sem limite" — não bloqueiam, senão o vendedor
  // que zera o campo pararia a cadência inteira sem entender por quê.
  if (ctx.regras.max_messages_per_day > 0 && ctx.mensagensHoje >= ctx.regras.max_messages_per_day) {
    return "limite_do_dia";
  }
  if (
    ctx.regras.min_interval_minutes > 0 &&
    ctx.minutosDesdeUltimoEnvio !== null &&
    ctx.minutosDesdeUltimoEnvio < ctx.regras.min_interval_minutes
  ) {
    return "intervalo_minimo";
  }
  if (
    dentroDaJanelaSilenciosa(
      ctx.horaLocal,
      ctx.regras.quiet_hours_start,
      ctx.regras.quiet_hours_end,
    )
  ) {
    return "quiet_hours";
  }
  return null;
}

/**
 * Minutos de espera antes de tentar de novo, quando o bloqueio e temporal
 * (janela silenciosa, teto do dia, intervalo minimo).
 *
 * D059: o motor marcava a tarefa como `skipped` e o claim seguinte nunca mais
 * a via — a mensagem do contato se perdia para sempre. Quem volta do bloqueio
 * e reagendada para o primeiro instante permitido.
 */
export function minutosParaProximaTentativa(
  motivo: MotivoDeBloqueio,
  ctx: {
    regras: RegrasDeContato;
    horaLocal: string;
    minutosDesdeUltimoEnvio: number | null;
  },
): number {
  const agora = minutosDoDia(ctx.horaLocal);
  switch (motivo) {
    case "quiet_hours": {
      const fim = minutosDoDia(ctx.regras.quiet_hours_end);
      if (fim === null || agora === null) return 15;
      const espera = (fim - agora + 1440) % 1440;
      return Math.max(1, espera + 1);
    }
    case "limite_do_dia": {
      if (agora === null) return 60;
      // O teto recomeca na virada local do dia (UTC-3).
      return Math.max(1, 1440 - agora + 5);
    }
    case "intervalo_minimo": {
      const falta = ctx.regras.min_interval_minutes - (ctx.minutosDesdeUltimoEnvio ?? 0);
      return Math.max(1, falta);
    }
  }
}

/** Texto para a nota da tarefa, legível para quem abrir a cadência depois. */
export function explicarBloqueio(motivo: MotivoDeBloqueio, regras: RegrasDeContato): string {
  switch (motivo) {
    case "quiet_hours":
      return `Janela silenciosa do vendedor (${regras.quiet_hours_start}-${regras.quiet_hours_end}). Não enviado.`;
    case "limite_do_dia":
      return `Teto de ${regras.max_messages_per_day} mensagens por dia atingido para o vendedor. Não enviado.`;
    case "intervalo_minimo":
      return `Intervalo mínimo de ${regras.min_interval_minutes} min entre envios ao mesmo contato. Não enviado.`;
  }
}
