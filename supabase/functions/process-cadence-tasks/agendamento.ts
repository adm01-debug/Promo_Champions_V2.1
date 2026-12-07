/**
 * Agenda os passos de cadência em horas úteis (RB-043).
 *
 * A matrícula (SQL) cria o passo com `offset_hours` e `scheduled_at` NULL; a
 * cada rodada o processador lê esses passos, carrega o calendário (DP V3 ou o
 * padrão seg–sex 08–18) e grava o instante. Sem instante, o claim não pega o
 * passo — nada sai antes da hora.
 */
import { toBusinessDate } from "../_shared/business-date.ts";
import {
  type Calendario,
  carregarCalendario,
  type ConfigCalendarioDp,
  MAX_DIAS_JANELA,
  somarHorasUteis,
} from "../_shared/calendario-horas-uteis.ts";

export interface PassoSemAgenda {
  id: string;
  /** Início da contagem: started_at da matrícula. */
  inicio: string;
  offsetHoras: number;
}

export interface Agenda {
  id: string;
  scheduled_at: string;
  scheduled_date: string;
}

/** Janela de feriados que cobre todos os prazos do lote. */
export function janelaDoLote(passos: PassoSemAgenda[]): { de: string; ate: string } | null {
  const inicios = passos.map((p) => Date.parse(p.inicio)).filter(Number.isFinite);
  if (inicios.length === 0) return null;
  const de = toBusinessDate(new Date(Math.min(...inicios)));
  // 2000 h úteis (teto do passo) ≈ 200 dias de expediente ≈ 290 corridos;
  // 400 dá folga para feriados e fica abaixo do teto da API do DP.
  const ate = new Date(Date.parse(`${de}T00:00:00Z`) + Math.min(400, MAX_DIAS_JANELA) * 86_400_000)
    .toISOString().slice(0, 10);
  return { de, ate };
}

/** Prazo de cada passo. Passo com dado inválido fica de fora (sem agenda). */
export function calcularAgenda(passos: PassoSemAgenda[], calendario: Calendario): Agenda[] {
  const agenda: Agenda[] = [];
  for (const passo of passos) {
    const inicio = new Date(passo.inicio);
    if (!Number.isFinite(inicio.getTime()) || !(passo.offsetHoras > 0)) continue;
    const prazo = somarHorasUteis(inicio, passo.offsetHoras, calendario);
    agenda.push({ id: passo.id, scheduled_at: prazo.toISOString(), scheduled_date: toBusinessDate(prazo) });
  }
  return agenda;
}

/** Linha devolvida pela consulta dos passos sem agenda. */
export interface LinhaSemAgenda {
  id: string;
  cadence_step: { offset_hours: number | string | null } | null;
  prospect_cadence: { started_at: string | null } | null;
}

export function paraPassos(linhas: LinhaSemAgenda[]): PassoSemAgenda[] {
  const passos: PassoSemAgenda[] = [];
  for (const linha of linhas) {
    const offset = Number(linha.cadence_step?.offset_hours);
    const inicio = linha.prospect_cadence?.started_at;
    if (!inicio || !(offset > 0)) continue;
    passos.push({ id: linha.id, inicio, offsetHoras: offset });
  }
  return passos;
}

/** Carrega o calendário do lote e devolve a agenda (lança se o DP falhar). */
export async function agendarLote(
  passos: PassoSemAgenda[],
  configDp: ConfigCalendarioDp | null,
  opcoes: { fetch?: typeof fetch; agoraMs?: number } = {},
): Promise<{ agenda: Agenda[]; fonte: Calendario["fonte"] }> {
  const janela = janelaDoLote(passos);
  if (!janela) return { agenda: [], fonte: configDp ? "dp" : "padrao" };
  const calendario = await carregarCalendario(configDp, janela.de, janela.ate, opcoes);
  return { agenda: calcularAgenda(passos, calendario), fonte: calendario.fonte };
}
