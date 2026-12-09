/**
 * Regras puras do agendamento de relatórios (tabela report_schedules):
 * validação do formulário, cálculo de next_run_at e links internos.
 * Horários são de São Paulo (UTC-3 fixo, sem horário de verão desde 2019) —
 * o mesmo fuso que o restante do sistema usa para "dia".
 */
export type FrequenciaDoAgendamento = 'daily' | 'weekly' | 'monthly';
export type FormatoDoAgendamento = 'csv' | 'xlsx' | 'pdf';

export const ROTULO_DA_FREQUENCIA: Record<FrequenciaDoAgendamento, string> = {
  daily: 'Diário',
  weekly: 'Semanal',
  monthly: 'Mensal',
};

export const ROTULO_DO_FORMATO: Record<FormatoDoAgendamento, string> = {
  csv: 'CSV',
  xlsx: 'Excel (XLSX)',
  pdf: 'PDF',
};

export const DIAS_DA_SEMANA = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
] as const;

const OFFSET_SP_MS = 3 * 60 * 60 * 1000;

export interface RegraDeAgenda {
  frequency: FrequenciaDoAgendamento;
  /** 0 (domingo) a 6. Usado só no semanal. */
  day_of_week: number | null;
  /** 1 a 31. Usado só no mensal; mês curto cai no último dia. */
  day_of_month: number | null;
  /** "HH:MM" ou "HH:MM:SS". */
  time_of_day: string;
}

export function lerHorario(horario: string): { h: number; m: number } | null {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(horario.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return { h, m: min };
}

function diasNoMes(ano: number, mesZero: number): number {
  return new Date(Date.UTC(ano, mesZero + 1, 0)).getUTCDate();
}

/**
 * Próxima execução estritamente depois de `agora`, como ISO UTC.
 * Retorna null se a regra for inválida.
 */
export function calcularProximaExecucao(
  regra: RegraDeAgenda,
  agora: Date = new Date()
): string | null {
  const hora = lerHorario(regra.time_of_day);
  if (!hora) return null;
  // "Relógio de parede" de São Paulo representado em campos UTC.
  const local = new Date(agora.getTime() - OFFSET_SP_MS);
  const ano = local.getUTCFullYear();
  const mes = local.getUTCMonth();
  const dia = local.getUTCDate();
  const aoRelogio = (a: number, m: number, d: number) =>
    Date.UTC(a, m, d, hora.h, hora.m, 0, 0);
  const paraIso = (ms: number) => new Date(ms + OFFSET_SP_MS).toISOString();
  const agoraLocal = local.getTime();

  if (regra.frequency === 'daily') {
    let alvo = aoRelogio(ano, mes, dia);
    if (alvo <= agoraLocal) alvo += 24 * 60 * 60 * 1000;
    return paraIso(alvo);
  }

  if (regra.frequency === 'weekly') {
    const dow = regra.day_of_week;
    if (dow === null || !Number.isInteger(dow) || dow < 0 || dow > 6) return null;
    const adiante = (dow - local.getUTCDay() + 7) % 7;
    let alvo = aoRelogio(ano, mes, dia + adiante);
    if (alvo <= agoraLocal) alvo += 7 * 24 * 60 * 60 * 1000;
    return paraIso(alvo);
  }

  const dom = regra.day_of_month;
  if (dom === null || !Number.isInteger(dom) || dom < 1 || dom > 31) return null;
  for (let i = 0; i < 3; i += 1) {
    const ref = new Date(Date.UTC(ano, mes + i, 1));
    const a = ref.getUTCFullYear();
    const m = ref.getUTCMonth();
    const alvo = aoRelogio(a, m, Math.min(dom, diasNoMes(a, m)));
    if (alvo > agoraLocal) return paraIso(alvo);
  }
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Separa por vírgula/;/quebra de linha, tira vazios e repetidos (sem caixa). */
export function listarEmails(texto: string): string[] {
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const bruto of texto.split(/[\s,;]+/)) {
    const e = bruto.trim();
    if (!e || vistos.has(e.toLowerCase())) continue;
    vistos.add(e.toLowerCase());
    saida.push(e);
  }
  return saida;
}

export interface FormularioDeAgendamento {
  report_id: string;
  frequency: FrequenciaDoAgendamento;
  day_of_week: number | null;
  day_of_month: number | null;
  time_of_day: string;
  recipients: string[];
  format: FormatoDoAgendamento;
}

/** Lista de erros em PT-BR; vazia = formulário válido. */
export function validarAgendamento(f: FormularioDeAgendamento): string[] {
  const erros: string[] = [];
  if (!f.report_id) erros.push('Escolha o relatório.');
  if (!lerHorario(f.time_of_day)) erros.push('Informe o horário no formato HH:MM.');
  if (
    f.frequency === 'weekly' &&
    (f.day_of_week === null || f.day_of_week < 0 || f.day_of_week > 6)
  ) {
    erros.push('Escolha o dia da semana.');
  }
  if (
    f.frequency === 'monthly' &&
    (f.day_of_month === null || f.day_of_month < 1 || f.day_of_month > 31)
  ) {
    erros.push('Informe o dia do mês (1 a 31).');
  }
  if (f.recipients.length === 0) erros.push('Informe ao menos um destinatário.');
  const invalidos = f.recipients.filter(e => !EMAIL.test(e));
  if (invalidos.length > 0) erros.push(`E-mail inválido: ${invalidos.join(', ')}`);
  return erros;
}

export function resumoDaAgenda(r: RegraDeAgenda): string {
  const hora = r.time_of_day.slice(0, 5);
  if (r.frequency === 'daily') return `Todo dia às ${hora}`;
  if (r.frequency === 'weekly')
    return `Toda ${(DIAS_DA_SEMANA[r.day_of_week ?? 1] ?? '').toLowerCase()} às ${hora}`;
  return `Todo dia ${r.day_of_month ?? 1} às ${hora}`;
}

// ------------------------------------------------------------ Links internos

export type SituacaoDoLink = 'ativo' | 'revogado' | 'expirado';

export function situacaoDoLink(
  t: { is_active: boolean; expires_at: string | null },
  agora: Date = new Date()
): SituacaoDoLink {
  if (!t.is_active) return 'revogado';
  if (t.expires_at && new Date(t.expires_at).getTime() < agora.getTime())
    return 'expirado';
  return 'ativo';
}

/** "https://app.exemplo.com/x, Exemplo.com" -> ["app.exemplo.com", "exemplo.com"]. */
export function normalizarDominios(texto: string): string[] {
  const saida = new Set<string>();
  for (const bruto of texto.split(/[\s,;]+/)) {
    const t = bruto.trim().toLowerCase();
    if (!t) continue;
    try {
      saida.add(new URL(t.includes('://') ? t : `https://${t}`).hostname);
    } catch {
      /* entrada inválida é descartada */
    }
  }
  return [...saida];
}

/**
 * Domínio de origem permitido? Lista vazia = sem restrição. A checagem só
 * vale quando o relatório é aberto dentro de um iframe (embed); aberto direto
 * pelo usuário logado, o link interno não depende de domínio.
 */
export function origemPermitida(
  permitidos: string[] | null,
  origem: string | null,
  emIframe: boolean
): boolean {
  if (!permitidos || permitidos.length === 0 || !emIframe) return true;
  if (!origem) return false;
  let host: string;
  try {
    host = new URL(origem).hostname.toLowerCase();
  } catch {
    return false;
  }
  return permitidos.some(d => host === d || host.endsWith(`.${d}`));
}

export function montarLinkInterno(origin: string, token: string): string {
  return `${origin}/relatorios-custom/link/${token}`;
}
