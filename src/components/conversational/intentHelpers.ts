import type { Objection } from './meetingSummaryHelpers';

export type IntentType =
  'buying_signal' | 'objection' | 'comparison' | 'technical' | 'closing' | 'followup';

export interface Intent {
  type: IntentType;
  label: string;
  /**
   * Nenhuma fonte do banco grava confianca; fica opcional e so e exibida
   * quando houver. Antes era 0.85/0.92 fixo e saia na tela como "85% conf.".
   */
  confidence?: number;
  /** null quando a fonte nao tem instante (objections_summary nao tem). */
  timestamp_sec: number | null;
  excerpt: string;
  /** Categoria da objecao medida (`objections_summary`), quando houver. */
  objection_category?: Objection['category'];
}

/**
 * Monta a lista de "intents" de uma ligacao a partir do que existe no banco.
 *
 * Antes, RecordingSummaryDrawer.tsx:47 e NeuralSentimentTimeline.tsx:40 (o MESMO
 * trecho duplicado) inventavam o instante de cada objecao com
 * `timestamp_sec: 120 + idx * 45  // mock timestamp` e, quando key_topics
 * continha 'Competitor', empilhavam um intent inteiro fabricado — rotulo
 * "Mencao a Concorrente", `timestamp_sec: 300` e o trecho literal "O cliente
 * mencionou o concorrente principal ao falar sobre preco", que nao sai de
 * nenhuma transcricao. A confianca tambem era inventada (0.85 e 0.92) e era
 * renderizada como "85% conf." em IntentTracker.tsx:107.
 *
 * Fontes reais:
 *   - public.call_critical_moments -> timestamp_sec, quote, context, moment_type
 *     e severity (via useCriticalMoments);
 *   - public.competitor_mentions   -> timestamp_sec, competitor_name e
 *     context_snippet (via useCompetitorMentions);
 *   - call_recordings.objections_summary -> texto e categoria da objecao. NAO
 *     tem instante: por isso a objecao entra com timestamp_sec = null e a tela
 *     mostra "—" em vez de um horario inventado.
 *
 * Nenhuma fonte traz confianca, entao `confidence` deixa de ser preenchida e a
 * tela nao mostra porcentagem nenhuma.
 */

export interface MomentoCritico {
  id: string;
  moment_type: string;
  severity: string;
  timestamp_sec: number;
  quote: string | null;
  context: string | null;
}

export interface MencaoConcorrente {
  id: string;
  competitor_name: string;
  timestamp_sec: number | null;
  context_snippet: string | null;
  /** Ativo de enablement sugerido para esse concorrente, quando houver. */
  battle_card_id?: string | null;
}

/** moment_type do banco -> tipo de intent da UI. */
function tipoDoMomento(momentType: string): IntentType {
  const t = momentType.toLowerCase();
  if (t.includes('objec')) return 'objection';
  if (t.includes('tecn') || t.includes('technical')) return 'technical';
  if (t.includes('clos') || t.includes('fecham')) return 'closing';
  if (t.includes('compet') || t.includes('concorr')) return 'comparison';
  if (t.includes('buy') || t.includes('compra') || t.includes('sinal'))
    return 'buying_signal';
  return 'followup';
}

function rotuloDoMomento(momentType: string): string {
  const legiveis: Record<string, string> = {
    objection: 'Objeção',
    price_objection: 'Objeção de preço',
    competitor_mention: 'Menção a concorrente',
    buying_signal: 'Sinal de compra',
    risk: 'Risco',
    next_step: 'Próximo passo',
  };
  return legiveis[momentType] ?? momentType.replace(/_/g, ' ');
}

export function derivarIntents(entrada: {
  objections?: Objection[] | null;
  momentos?: MomentoCritico[] | null;
  mencoes?: MencaoConcorrente[] | null;
}): Intent[] {
  const intents: Intent[] = [];

  for (const m of entrada.momentos ?? []) {
    const texto = m.quote?.trim() || m.context?.trim();
    if (!texto) continue;
    intents.push({
      type: tipoDoMomento(m.moment_type),
      label: rotuloDoMomento(m.moment_type),
      timestamp_sec: m.timestamp_sec,
      excerpt: texto,
    });
  }

  for (const c of entrada.mencoes ?? []) {
    intents.push({
      type: 'comparison',
      label: `Menção a ${c.competitor_name}`,
      timestamp_sec: c.timestamp_sec,
      excerpt:
        c.context_snippet?.trim() ||
        `Concorrente ${c.competitor_name} citado na ligação.`,
    });
  }

  for (const o of entrada.objections ?? []) {
    const texto = o.text?.trim();
    if (!texto) continue;
    intents.push({
      // 'preço' é a única categoria que a UI separa como objeção dura.
      type: o.category === 'preço' ? 'objection' : 'followup',
      label: o.category ? `Objeção — ${o.category}` : 'Objeção',
      // objections_summary não guarda instante: sem invenção.
      timestamp_sec: null,
      excerpt: texto,
      objection_category: o.category,
    });
  }

  // Com instante primeiro, em ordem de ligação; sem instante no fim.
  return intents.sort((a, b) => {
    if (a.timestamp_sec === null && b.timestamp_sec === null) return 0;
    if (a.timestamp_sec === null) return 1;
    if (b.timestamp_sec === null) return -1;
    return a.timestamp_sec - b.timestamp_sec;
  });
}

/** mm:ss, ou "—" quando a fonte nao tem instante. */
export function formatarInstante(segundos: number | null): string {
  if (segundos === null || !Number.isFinite(segundos) || segundos < 0) return '—';
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Escolhe a mencao a concorrente que o cartao de battle card deve usar numa
 * virada de sentimento.
 *
 * Antes, SentimentTimelineChart.tsx:240 passava `battleCardId="mock-id"` e
 * `competitorName="Concorrente Direto"` fixos. 'mock-id' nao e UUID: a consulta
 * em sales_enablement_assets nunca casa, o componente cai no
 * `if (isLoading || !asset) return null` e o cartao NUNCA aparece — a sugestao
 * de battle card era decorativa.
 *
 * Regra: entre as mencoes que tem battle_card_id, vence a mais proxima do
 * instante da virada; sem instante na virada, vence a primeira da ligacao.
 * Sem mencao com battle card, devolve null e o cartao simplesmente nao e
 * renderizado — em vez de ser renderizado com id falso.
 */
export function escolherBattleCard(
  mencoes: MencaoConcorrente[] | null | undefined,
  instanteDaVirada: number | null
): { battleCardId: string; competitorName: string } | null {
  const comCartao = (mencoes ?? []).filter(
    (m): m is MencaoConcorrente & { battle_card_id: string } =>
      typeof m.battle_card_id === 'string' && m.battle_card_id.length > 0
  );
  // Desestruturar em vez de indexar: com noUncheckedIndexedAccess,
  // comCartao[0] seria T | undefined.
  const [primeira, ...resto] = comCartao;
  if (!primeira) return null;

  const distancia = (m: MencaoConcorrente) =>
    m.timestamp_sec === null || instanteDaVirada === null
      ? Number.POSITIVE_INFINITY
      : Math.abs(m.timestamp_sec - instanteDaVirada);

  const escolhida =
    instanteDaVirada === null
      ? primeira
      : resto.reduce(
          (melhor, m) => (distancia(m) < distancia(melhor) ? m : melhor),
          primeira
        );

  return {
    battleCardId: escolhida.battle_card_id,
    competitorName: escolhida.competitor_name,
  };
}
