import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Follow-up de orçamento em horas úteis (RB-043; plano-D3, RN-05).
 * O prazo em horas é calculado no servidor (edge process-cadence-tasks, pelo
 * calendário do DP V3); aqui só mostramos.
 */

export type PrioridadeFollowUp = 'alta' | 'media' | 'baixa';

export const PRIORIDADES_FOLLOW_UP: ReadonlyArray<{
  valor: PrioridadeFollowUp;
  rotulo: string;
  descricao: string;
}> = [
  { valor: 'alta', rotulo: 'Alta', descricao: 'Retornos em 4, 24 e 48 h úteis' },
  { valor: 'media', rotulo: 'Média', descricao: 'Retornos em 24 e 48 h úteis' },
  { valor: 'baixa', rotulo: 'Baixa', descricao: 'Retorno em 48 h úteis' },
];

/** Sem prioridade vale Média (mesma regra do BizProc 4852). */
export function prioridadeOuPadrao(valor: string | null | undefined): PrioridadeFollowUp {
  return valor === 'alta' || valor === 'media' || valor === 'baixa' ? valor : 'media';
}

interface PassoComPrazo {
  day_number: number;
  offset_hours?: number | string | null;
}

function horasDoPasso(passo: PassoComPrazo): number | null {
  if (passo.offset_hours === null || passo.offset_hours === undefined) return null;
  const horas = Number(passo.offset_hours);
  return Number.isFinite(horas) && horas > 0 ? horas : null;
}

function formatarHoras(horas: number): string {
  return String(Number(horas.toFixed(2))).replace('.', ',');
}

/** "+4 h úteis" / "Dia 3"; versão curta "4h" / "D3" para os chips. */
export function rotuloDoPrazo(passo: PassoComPrazo, curto = false): string {
  const horas = horasDoPasso(passo);
  if (horas !== null)
    return curto ? `${formatarHoras(horas)}h` : `+${formatarHoras(horas)} h úteis`;
  return curto ? `D${passo.day_number}` : `Dia ${passo.day_number}`;
}

interface TarefaAgendada {
  scheduled_date: string;
  scheduled_at?: string | null;
  step?: PassoComPrazo | null;
}

/** Quando a tarefa vence, como o vendedor lê. */
export function quandoVence(tarefa: TarefaAgendada): string {
  if (tarefa.scheduled_at) {
    return format(parseISO(tarefa.scheduled_at), "dd MMM yyyy 'às' HH:mm", {
      locale: ptBR,
    });
  }
  if (tarefa.step && horasDoPasso(tarefa.step) !== null) {
    return 'Calculando o horário (horas úteis)…';
  }
  return format(parseISO(tarefa.scheduled_date), 'dd MMM yyyy', { locale: ptBR });
}

/**
 * Instante gravado quando o vendedor reagenda para um dia: abertura do
 * expediente (08:00 em São Paulo, UTC−3 sem horário de verão desde 2019).
 */
export function inicioDoExpediente(dataIso: string): string {
  return new Date(`${dataIso}T08:00:00-03:00`).toISOString();
}
