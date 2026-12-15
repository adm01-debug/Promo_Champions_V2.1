/**
 * Agenda os passos de cadência no calendário do negócio (RB-043).
 *
 * A inscrição (SQL) deixa TODO passo com `scheduled_at` NULL e só uma data
 * provisória. A cada rodada o motor lê esses passos, carrega o calendário (DP
 * V3 ou o padrão seg–sex 08–18) e:
 *   - passo em horas úteis: início + horas úteis;
 *   - passo em dias úteis depois do envio: o N-ésimo dia útil, na hora de
 *     abertura da janela da cadência (não num 10:00 inventado);
 *   - passo antes do vencimento: conta de trás a partir do último dia útil
 *     dentro da validade (0 = o próprio fecho);
 *   - um toque por dia útil dentro da mesma inscrição;
 *   - passo que não cabe antes do fecho fica de fora (validade curta).
 *
 * Calendário: UMA conta só, a do kit `_shared/calendario-horas-uteis.ts`.
 */
import { BUSINESS_TZ, toBusinessDate } from "../_shared/business-date.ts";
import {
  type Calendario,
  carregarCalendario,
  type ConfigCalendarioDp,
  ehDiaUtil,
  MAX_DIAS_JANELA,
  somarHorasUteis,
} from "../_shared/calendario-horas-uteis.ts";

export interface PassoSemAgenda {
  id: string;
  /** Inscrição dona do passo: um toque por dia útil dentro dela. */
  lote: string;
  /** Início da contagem: started_at da matrícula. */
  inicio: string;
  /** Vencimento da proposta: âncora do passo "antes do vencimento". */
  validade: string | null;
  /** Hora local do toque nos passos contados em dias úteis. */
  hora: string;
  /** Dias da semana permitidos (ISO 1=seg ... 7=dom). */
  diasDaSemana: readonly number[];
  ancora: "depois_do_envio" | "antes_do_vencimento";
  /** null quando o passo só tem day_number (cadência antiga). */
  offsetHoras: number | null;
  offsetDias: number;
  ordem: number;
}

export interface Agenda {
  id: string;
  scheduled_at: string;
  scheduled_date: string;
}

/** Linha devolvida pela consulta dos passos sem agenda. */
export interface LinhaSemAgenda {
  id: string;
  cadence_step: {
    offset_hours: number | string | null;
    day_number: number | null;
    ancora: string | null;
    dias_uteis: number | null;
    horas_uteis: number | string | null;
    step_order: number | null;
  } | null;
  prospect_cadence: {
    id: string;
    started_at: string | null;
    quote: { valid_until: string | null } | null;
    cadence: { allowed_start: string | null; allowed_weekdays: number[] | null } | null;
  } | null;
}

const DIAS_PADRAO = [1, 2, 3, 4, 5] as const;
const LIMITE_DIAS = 800;

function horaValida(hora: string | null | undefined): string {
  const m = /^(\d{2}):(\d{2})/.exec(String(hora ?? "").trim());
  if (!m) return "10:00";
  const h = Math.min(Math.max(Number(m[1]), 0), 23);
  const mi = Math.min(Math.max(Number(m[2]), 0), 59);
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}

function diaUtc(dataIso: string): number {
  return Date.parse(`${dataIso}T00:00:00Z`);
}

function isoDoDia(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Instante do toque: `dataIso` na hora local de São Paulo. */
export function instanteDoToque(dataIso: string, hora: string): Date {
  // São Paulo não tem horário de verão desde 2019 (−03:00 o ano todo).
  return new Date(`${dataIso}T${hora}:00-03:00`);
}

/** Dia permitido pela cadência: dia útil do calendário e da semana dela. */
function diaDoToque(dataIso: string, calendario: Calendario, diasDaSemana: readonly number[]): boolean {
  if (!ehDiaUtil(dataIso, calendario)) return false;
  if (diasDaSemana.length === 0) return true;
  const iso = new Date(`${dataIso}T00:00:00Z`).getUTCDay();
  return diasDaSemana.includes(iso === 0 ? 7 : iso);
}

/**
 * Anda `dias` dias permitidos para a frente. 0 devolve o próprio dia se ele for
 * permitido (senão o primeiro permitido depois); 1 devolve o PRÓXIMO permitido.
 */
export function andarDias(
  dataIso: string,
  dias: number,
  calendario: Calendario,
  diasDaSemana: readonly number[] = DIAS_PADRAO,
): string | null {
  let ms = diaUtc(dataIso);
  let resta = Math.max(dias, 0);
  if (resta > 0) ms += 86_400_000;
  for (let i = 0; i < LIMITE_DIAS; i++) {
    const iso = isoDoDia(ms);
    if (diaDoToque(iso, calendario, diasDaSemana)) {
      if (resta <= 1) return iso;
      resta -= 1;
    }
    ms += 86_400_000;
  }
  return null;
}

/** Recua `dias` dias permitidos (1 = dia permitido anterior; 0 = o próprio). */
export function recuarDias(
  dataIso: string,
  dias: number,
  calendario: Calendario,
  diasDaSemana: readonly number[] = DIAS_PADRAO,
): string | null {
  let ms = diaUtc(dataIso);
  let resta = Math.max(dias, 0);
  if (resta > 0) ms -= 86_400_000;
  for (let i = 0; i < LIMITE_DIAS; i++) {
    const iso = isoDoDia(ms);
    if (diaDoToque(iso, calendario, diasDaSemana)) {
      if (resta <= 1) return iso;
      resta -= 1;
    }
    ms -= 86_400_000;
  }
  return null;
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

/**
 * Planeja os toques. Devolve o instante de cada passo que cabe na cadência;
 * o passo que não cabe (validade curta ou dado inválido) fica fora da agenda.
 */
export function calcularAgenda(passos: PassoSemAgenda[], calendario: Calendario): Agenda[] {
  const agenda: Agenda[] = [];
  const ocupados = new Set<string>();
  const fecho = new Map<string, string | null>();

  const chave = (dia: string, lote: string) => `${lote}|${dia}`;

  const push = (passo: PassoSemAgenda, dia: string, hora: string) => {
    ocupados.add(chave(dia, passo.lote));
    agenda.push({
      id: passo.id,
      scheduled_at: instanteDoToque(dia, hora).toISOString(),
      scheduled_date: dia,
    });
  };

  const ordenados = [...passos].sort((a, b) => {
    if (a.lote !== b.lote) return a.lote < b.lote ? -1 : 1;
    return a.ordem - b.ordem;
  });

  // 1. Toques presos ao vencimento: contam de trás para frente e têm a
  //    prioridade sobre os dias — o fecho nunca é cortado.
  for (const passo of ordenados.filter((p) => p.ancora === "antes_do_vencimento")) {
    if (!passo.validade) continue;
    const ultimo = recuarDias(passo.validade, 0, calendario, passo.diasDaSemana);
    if (!ultimo) continue;
    if (!fecho.has(passo.lote)) fecho.set(passo.lote, ultimo);

    let dia = recuarDias(ultimo, passo.offsetDias, calendario, passo.diasDaSemana);
    if (!dia) continue;
    while (ocupados.has(chave(dia, passo.lote))) {
      const anterior = recuarDias(dia, 1, calendario, passo.diasDaSemana);
      if (!anterior) {
        dia = null;
        break;
      }
      dia = anterior;
    }
    if (!dia || diaUtc(dia) < diaUtc(toBusinessDate(passo.inicio))) continue;
    push(passo, dia, passo.hora);
  }

  // 2. Toques depois do envio: contam para a frente, cedem o dia a quem veio
  //    antes e saem quando a validade não tem dia sobrando.
  for (const passo of ordenados.filter((p) => p.ancora !== "antes_do_vencimento")) {
    const limite = passo.validade
      ? (fecho.get(passo.lote) ?? recuarDias(passo.validade, 0, calendario, passo.diasDaSemana))
      : null;
    if (passo.validade && !fecho.has(passo.lote)) fecho.set(passo.lote, limite);

    // Passo em horas úteis: o instante é a conta, não um dia com hora fixa.
    if (passo.offsetHoras !== null && passo.offsetHoras > 0) {
      const prazo = somarHorasUteis(new Date(passo.inicio), passo.offsetHoras, calendario);
      const diaDoPrazo = toBusinessDate(prazo);
      ocupados.add(chave(diaDoPrazo, passo.lote));
      agenda.push({
        id: passo.id,
        scheduled_at: prazo.toISOString(),
        scheduled_date: diaDoPrazo,
      });
      continue;
    }

    let dia = andarDias(
      toBusinessDate(passo.inicio),
      Math.max(passo.offsetDias, 1),
      calendario,
      passo.diasDaSemana,
    );
    if (!dia) continue;

    while (ocupados.has(chave(dia, passo.lote))) {
      const proximo = andarDias(dia, 1, calendario, passo.diasDaSemana);
      if (!proximo) {
        dia = null;
        break;
      }
      dia = proximo;
    }
    if (!dia) continue;
    if (limite && diaUtc(dia) > diaUtc(limite)) continue;
    push(passo, dia, passo.hora);
  }

  return agenda;
}

export function paraPassos(linhas: LinhaSemAgenda[]): PassoSemAgenda[] {
  const passos: PassoSemAgenda[] = [];
  for (const linha of linhas) {
    const step = linha.cadence_step;
    const pc = linha.prospect_cadence;
    if (!step || !pc?.started_at) continue;
    const horas = Number(step.horas_uteis ?? step.offset_hours);
    const dias = Number(step.dias_uteis ?? Math.max(Number(step.day_number ?? 1) - 1, 0));
    passos.push({
      id: linha.id,
      lote: pc.id,
      inicio: pc.started_at,
      validade: pc.quote?.valid_until ?? null,
      hora: horaValida(pc.cadence?.allowed_start),
      diasDaSemana: pc.cadence?.allowed_weekdays?.length ? pc.cadence.allowed_weekdays : DIAS_PADRAO,
      ancora: step.ancora === "antes_do_vencimento" ? "antes_do_vencimento" : "depois_do_envio",
      offsetHoras: Number.isFinite(horas) && horas > 0 ? horas : null,
      offsetDias: Number.isFinite(dias) ? dias : 0,
      ordem: Number(step.step_order ?? 0),
    });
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

export { BUSINESS_TZ };
