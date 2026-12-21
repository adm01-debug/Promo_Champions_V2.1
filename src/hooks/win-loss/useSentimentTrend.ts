import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { parseRows } from '@/lib/supabase/parseRows';
import { isLostSaleStatus, isWonSaleStatus } from '@/constants';
import { winRate } from '@/lib/winRate';

interface SentimentTrendPoint {
  quarter: string;
  avgSentiment: number;
  winRate: number;
  count: number;
}

interface InsightRow {
  recording_id: string;
  sentiment_score: number | null;
  created_at: string;
  call_recordings?: { recorded_at: string | null; sale_id: string | null } | null;
}
interface TimelineRow {
  recording_id: string;
  score: number | null;
  created_at: string;
  call_recordings?: { recorded_at: string | null; sale_id: string | null } | null;
}
interface SaleRow {
  id: string;
  status: string | null;
}

/** Sentimento consolidado de uma gravacao, ja resolvido para a serie. */
interface RecordingSentiment {
  score: number;
  recordedAt: string;
  saleId: string | null;
  /** Qual tabela deu o numero; call_insights tem precedencia. */
  source: 'insight' | 'timeline';
  /**
   * created_at da linha de call_insights que venceu; so e lido quando
   * `source === 'insight'`, para desempatar gravacao com mais de uma linha.
   */
  sourceAt: string;
}

const quarterKey = (d: Date) => `${d.getFullYear()}·Q${Math.floor(d.getMonth() / 3) + 1}`;

export function useSentimentTrend() {
  return useQuery({
    queryKey: ['winloss-sentiment-trend'],
    queryFn: async (): Promise<SentimentTrendPoint[]> => {
      const since = new Date();
      since.setMonth(since.getMonth() - 18);
      const sinceIso = since.toISOString();

      // Duas funcoes gravam sentimento, em tabelas diferentes:
      //   - analyze-call (colar transcricao pronta) -> call_insights.sentiment_score
      //     (agregado -1..1 da chamada inteira);
      //   - analyze-sentiment-timeline (botao "Transcrever com IA") ->
      //     call_sentiment_timeline.score (um por segmento).
      // Ler so call_insights deixava de fora toda gravacao transcrita pela IA e
      // zerava a serie quando todo o sentimento vinha desse caminho.
      // call_recordings.sentiment_score nao existe (a consulta antiga falhava
      // com 42703 e a serie ficava sempre vazia).
      const [insightsRes, timelineRes] = await Promise.all([
        supabase
          .from('call_insights')
          .select(
            'recording_id, sentiment_score, created_at, call_recordings(recorded_at, sale_id)'
          )
          .gte('created_at', sinceIso)
          .not('sentiment_score', 'is', null),
        supabase
          .from('call_sentiment_timeline')
          .select(
            'recording_id, score, created_at, call_recordings(recorded_at, sale_id)'
          )
          .gte('created_at', sinceIso)
          .not('score', 'is', null),
      ]);

      const insightRows = parseRows<InsightRow>(insightsRes.data);
      const timelineRows = parseRows<TimelineRow>(timelineRes.data);

      const byRecording = new Map<string, RecordingSentiment>();

      // 1. Timeline: media dos segmentos da gravacao.
      const timelineAgg = new Map<
        string,
        { sum: number; count: number; recordedAt: string; saleId: string | null }
      >();
      timelineRows.forEach(r => {
        if (!r.recording_id) return;
        const agg = timelineAgg.get(r.recording_id) ?? {
          sum: 0,
          count: 0,
          recordedAt: r.call_recordings?.recorded_at ?? r.created_at,
          saleId: r.call_recordings?.sale_id ?? null,
        };
        agg.sum += Number(r.score) || 0;
        agg.count += 1;
        timelineAgg.set(r.recording_id, agg);
      });
      timelineAgg.forEach((agg, recordingId) => {
        byRecording.set(recordingId, {
          score: agg.count ? agg.sum / agg.count : 0,
          recordedAt: agg.recordedAt,
          saleId: agg.saleId,
          source: 'timeline',
          sourceAt: agg.recordedAt,
        });
      });

      // 2. call_insights tem precedencia: e o agregado da chamada inteira.
      //    analyze-call usa insert (nao upsert), entao pode haver mais de uma
      //    linha por gravacao — vale a mais recente.
      insightRows.forEach(r => {
        if (!r.recording_id) return;
        const current = byRecording.get(r.recording_id);
        if (current?.source === 'insight' && current.sourceAt >= r.created_at) return;
        byRecording.set(r.recording_id, {
          score: Number(r.sentiment_score) || 0,
          recordedAt: r.call_recordings?.recorded_at ?? r.created_at,
          saleId: r.call_recordings?.sale_id ?? null,
          source: 'insight',
          sourceAt: r.created_at,
        });
      });

      const samples = Array.from(byRecording.values());
      if (!samples.length) return [];

      const saleIds = Array.from(
        new Set(samples.map(s => s.saleId).filter((id): id is string => Boolean(id)))
      );
      const saleStatus = new Map<string, string>();
      if (saleIds.length) {
        const sales = await chunkedIn<SaleRow>(
          saleIds,
          chunk =>
            supabase
              .from('sales')
              .select('id, status')
              .in('id', chunk as string[]),
          { parallel: true, label: 'sentiment.sales' }
        );
        sales.forEach(s => saleStatus.set(s.id, s.status ?? ''));
      }

      const buckets = new Map<
        string,
        { sum: number; count: number; wins: number; losses: number }
      >();
      samples.forEach(s => {
        const q = quarterKey(new Date(s.recordedAt));
        const b = buckets.get(q) ?? { sum: 0, count: 0, wins: 0, losses: 0 };
        b.sum += s.score;
        b.count += 1;
        const status = s.saleId ? saleStatus.get(s.saleId) : undefined;
        if (isWonSaleStatus(status)) b.wins += 1;
        else if (isLostSaleStatus(status)) b.losses += 1;
        buckets.set(q, b);
      });
      return Array.from(buckets.entries())
        .map(([quarter, b]) => ({
          quarter,
          avgSentiment: b.count ? b.sum / b.count : 0,
          winRate: winRate(b.wins, b.losses),
          count: b.count,
        }))
        .sort((a, b) => a.quarter.localeCompare(b.quarter));
    },
    staleTime: 10 * 60_000,
  });
}
