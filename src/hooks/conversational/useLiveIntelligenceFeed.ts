import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Feed de inteligencia de ligacao, a partir do que a analise de IA realmente
 * gravou no banco.
 *
 * Antes, `LiveIntelligenceFeed` montava tres insights fixos no proprio
 * componente ("Concorrente Detectado: SalesForce", "Objecao de Preco", "Pico de
 * Engajamento") com setTimeout de 1s e ignorava o `recordingId`. Era dado
 * inventado em tela de producao.
 *
 * Fontes reais:
 *   - public.call_insights      -> objections, coaching_tips, key_moments,
 *                                 sentiment_label/score (gravados pela
 *                                 analise da ligacao);
 *   - public.competitor_mentions -> competitor_name, context_snippet
 *                                 (gravados por detect-competitor-mentions).
 *
 * Sem `recordingId`, traz os insights das ligacoes analisadas mais recentes —
 * e o que o hub mostra quando nao ha uma gravacao selecionada.
 */

export type LiveInsightType = 'battlecard' | 'objection' | 'sentiment' | 'competitor';

export interface LiveInsight {
  id: string;
  type: LiveInsightType;
  title: string;
  description: string;
  /** ISO do momento em que o insight foi gravado. */
  timestamp: string;
  priority: 'high' | 'medium' | 'low';
}

/** Quantas ligacoes recentes alimentam o feed quando nao ha gravacao escolhida. */
const LIGACOES_RECENTES = 5;
/** Teto de cartoes no feed — a lista e um alerta, nao um relatorio. */
const MAX_INSIGHTS = 12;
/** Abaixo disso o sentimento deixa de ser informativo e passa a ser alerta. */
const SENTIMENTO_CRITICO = -0.3;

interface InsightRow {
  id: string;
  recording_id: string;
  created_at: string;
  objections: unknown;
  coaching_tips: unknown;
  key_moments: unknown;
  sentiment_label: string | null;
  sentiment_score: number | null;
}

interface MentionRow {
  id: string;
  recording_id: string;
  created_at: string;
  competitor_name: string;
  context_snippet: string | null;
}

/** A coluna e `Json`: so entra no feed o que de fato for texto nao vazio. */
function textos(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map(item => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        const registro = item as Record<string, unknown>;
        const campo = registro.text ?? registro.label ?? registro.objection;
        if (typeof campo === 'string') return campo;
      }
      return '';
    })
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function momentos(
  valor: unknown
): Array<{ label: string; timestamp_sec: number | null }> {
  if (!Array.isArray(valor)) return [];
  return valor
    .map(item => {
      if (!item || typeof item !== 'object') return null;
      const registro = item as Record<string, unknown>;
      const label = typeof registro.label === 'string' ? registro.label.trim() : '';
      if (!label) return null;
      const seg = registro.timestamp_sec;
      return { label, timestamp_sec: typeof seg === 'number' ? seg : null };
    })
    .filter((m): m is { label: string; timestamp_sec: number | null } => m !== null);
}

function mmss(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function montarFeed(insights: InsightRow[], mencoes: MentionRow[]): LiveInsight[] {
  const feed: LiveInsight[] = [];

  for (const m of mencoes) {
    feed.push({
      id: `competitor:${m.id}`,
      type: 'competitor',
      title: `Concorrente citado: ${m.competitor_name}`,
      description:
        m.context_snippet?.trim() ||
        'Mencao detectada na ligacao. Abra o battlecard do concorrente.',
      timestamp: m.created_at,
      priority: 'high',
    });
  }

  for (const i of insights) {
    textos(i.objections).forEach((texto, idx) => {
      feed.push({
        id: `objection:${i.id}:${idx}`,
        type: 'objection',
        title: 'Objecao registrada',
        description: texto,
        timestamp: i.created_at,
        priority: 'medium',
      });
    });

    textos(i.coaching_tips).forEach((texto, idx) => {
      feed.push({
        id: `battlecard:${i.id}:${idx}`,
        type: 'battlecard',
        title: 'Sugestao de coaching',
        description: texto,
        timestamp: i.created_at,
        priority: 'medium',
      });
    });

    momentos(i.key_moments).forEach((m, idx) => {
      feed.push({
        id: `moment:${i.id}:${idx}`,
        type: 'sentiment',
        title:
          m.timestamp_sec === null
            ? 'Momento-chave'
            : `Momento-chave em ${mmss(m.timestamp_sec)}`,
        description: m.label,
        timestamp: i.created_at,
        priority: 'low',
      });
    });

    if (i.sentiment_label) {
      const critico = (i.sentiment_score ?? 0) <= SENTIMENTO_CRITICO;
      feed.push({
        id: `sentiment:${i.id}`,
        type: 'sentiment',
        title: `Sentimento da ligacao: ${i.sentiment_label}`,
        description:
          i.sentiment_score === null
            ? 'Classificacao da analise de IA.'
            : `Escore ${i.sentiment_score.toFixed(2)} (-1 a 1).${
                critico ? ' Abaixo do limite de alerta.' : ''
              }`,
        timestamp: i.created_at,
        priority: critico ? 'high' : 'low',
      });
    }
  }

  const peso = { high: 0, medium: 1, low: 2 } as const;
  return feed
    .sort((a, b) => {
      const porPrioridade = peso[a.priority] - peso[b.priority];
      if (porPrioridade !== 0) return porPrioridade;
      return b.timestamp.localeCompare(a.timestamp);
    })
    .slice(0, MAX_INSIGHTS);
}

export function useLiveIntelligenceFeed(recordingId?: string) {
  return useQuery({
    queryKey: ['live-intelligence-feed', recordingId ?? 'recentes'],
    queryFn: async (): Promise<LiveInsight[]> => {
      let consulta = supabase
        .from('call_insights')
        .select(
          'id, recording_id, created_at, objections, coaching_tips, key_moments, sentiment_label, sentiment_score'
        )
        .order('created_at', { ascending: false });

      consulta = recordingId
        ? consulta.eq('recording_id', recordingId)
        : consulta.limit(LIGACOES_RECENTES);

      const { data: insights, error } = await consulta;
      if (error) throw error;

      const linhas: InsightRow[] = insights ?? [];
      const ids = linhas.map(l => l.recording_id);
      if (recordingId && !ids.includes(recordingId)) ids.push(recordingId);
      if (ids.length === 0) return [];

      const { data: mencoes, error: erroMencoes } = await supabase
        .from('competitor_mentions')
        .select('id, recording_id, created_at, competitor_name, context_snippet')
        .in('recording_id', ids)
        .order('created_at', { ascending: false })
        .limit(MAX_INSIGHTS);
      if (erroMencoes) throw erroMencoes;

      const linhasMencoes: MentionRow[] = mencoes ?? [];
      return montarFeed(linhas, linhasMencoes);
    },
    staleTime: 30_000,
  });
}
