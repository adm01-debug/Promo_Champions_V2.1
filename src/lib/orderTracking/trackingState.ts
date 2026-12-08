import type { OrderStatus } from '@/components/orders/orderHelpers';
import { ALL_STAGES, TRACKS, type StageState, type TrackingStageKey } from './stages';

export interface TrackingFact {
  state: StageState;
  /** Data do marco realmente registrada no banco. `null` quando não há registro. */
  at: string | null;
}

export interface TrackingNps {
  sent_at: string | null;
  responded_at: string | null;
  score: number | null;
}

export interface TrackingInput {
  status: OrderStatus;
  events: Array<{ status: string; created_at: string }>;
  nps?: TrackingNps | null;
}

type StageSource =
  | { kind: 'order_event'; status: OrderStatus }
  | { kind: 'nps_sent' }
  | { kind: 'nps_responded' }
  | { kind: 'external' };

/**
 * Origem factual de cada marco do ciclo do pedido.
 *
 * Só há marco onde o Champion registra o fato (`orders`, `order_status_events`,
 * `nps_surveys`). As etapas de produção, faturamento e cobrança são produzidas
 * pelo Supply, Design e Finance: elas aparecem como `unmonitored` em vez de
 * serem preenchidas com dado inventado.
 */
const STAGE_SOURCE: Record<TrackingStageKey, StageSource> = {
  compras: { kind: 'external' },
  logistica_entrada: { kind: 'external' },
  triagem: { kind: 'external' },
  personalizacao: { kind: 'external' },
  manuseio: { kind: 'external' },
  expedicao: { kind: 'order_event', status: 'shipped' },
  logistica_final: { kind: 'order_event', status: 'shipped' },
  entregue: { kind: 'order_event', status: 'delivered' },
  nf_emitida: { kind: 'external' },
  parcela_paga: { kind: 'external' },
  em_dia: { kind: 'external' },
  quitado: { kind: 'external' },
  pos_venda: { kind: 'nps_sent' },
  suporte: { kind: 'external' },
  nps: { kind: 'nps_responded' },
};

/** Primeira data registrada de cada status — a mesma regra da linha do tempo. */
function firstDateByStatus(events: TrackingInput['events']): Map<string, string> {
  const out = new Map<string, string>();
  for (const ev of events) {
    if (!out.has(ev.status)) out.set(ev.status, ev.created_at);
  }
  return out;
}

function factFor(
  source: StageSource,
  dates: Map<string, string>,
  nps: TrackingNps | null
): TrackingFact {
  let at: string | null = null;

  switch (source.kind) {
    case 'order_event':
      at = dates.get(source.status) ?? null;
      break;
    case 'nps_sent':
      at = nps?.sent_at ?? null;
      break;
    case 'nps_responded':
      at = nps?.responded_at ?? null;
      break;
    case 'external':
      return { state: 'unmonitored', at: null };
  }

  return at ? { state: 'done', at } : { state: 'pending', at: null };
}

/**
 * Deriva o estado de cada um dos 15 marcos a partir de fatos do banco.
 *
 * `current` só é atribuído quando existe um marco concluído antes dele na mesma
 * trilha: assim nenhuma etapa futura é apresentada como "acontecendo agora".
 */
export function deriveTrackingStages(
  input: TrackingInput
): Record<TrackingStageKey, TrackingFact> {
  const dates = firstDateByStatus(input.events);
  const nps = input.nps ?? null;
  const cancelled = input.status === 'cancelled';

  const facts = {} as Record<TrackingStageKey, TrackingFact>;
  for (const stage of ALL_STAGES) {
    facts[stage.key] = factFor(STAGE_SOURCE[stage.key], dates, nps);
  }

  for (const track of TRACKS) {
    let reachedDone = false;
    for (const stage of track.stages) {
      const fact = facts[stage.key];
      if (fact.state === 'unmonitored') continue;
      if (fact.state === 'done') {
        reachedDone = true;
        continue;
      }
      if (fact.state === 'pending' && reachedDone) {
        facts[stage.key] = { state: 'current', at: null };
      }
      break;
    }
  }

  if (cancelled) {
    for (const stage of ALL_STAGES) {
      const state = facts[stage.key].state;
      if (state === 'pending' || state === 'current') {
        facts[stage.key] = { state: 'blocked', at: null };
      }
    }
  }

  return facts;
}

export interface TrackProgress {
  done: number;
  monitored: number;
}

/** Quantos marcos da trilha estão concluídos, considerando apenas os monitorados. */
export function trackProgress(
  stages: ReadonlyArray<{ key: TrackingStageKey }>,
  facts: Record<TrackingStageKey, TrackingFact>
): TrackProgress {
  let done = 0;
  let monitored = 0;
  for (const stage of stages) {
    const state = facts[stage.key].state;
    if (state === 'unmonitored') continue;
    monitored += 1;
    if (state === 'done') done += 1;
  }
  return { done, monitored };
}
