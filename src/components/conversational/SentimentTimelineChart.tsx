import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';
import {
  useSentimentTimeline,
  useAnalyzeSentiment,
} from '@/hooks/conversational/useSentimentTimeline';
import { detectShifts, formatTimestamp, type SentimentSegment } from './sentimentHelpers';
import type { RechartsTooltipProps } from '@/types/recharts';
import { severityHexColor, type CriticalMoment } from './criticalMomentsHelpers';
import type { Intent } from './IntentTracker';
import { Badge } from '@/components/ui/badge';
import { BattleCardSuggestion } from './BattleCardSuggestion';
import { escolherBattleCard } from './intentHelpers';
import { useCompetitorMentions } from '@/hooks/conversational/useCompetitorMentions';
import { motion, AnimatePresence } from 'framer-motion';
import { ResumoSentimentoLigacao } from './ResumoSentimentoLigacao';

interface Props {
  recordingId: string;
  currentTime?: number;
  onSeek?: (sec: number) => void;
  moments?: CriticalMoment[];
  intents?: Intent[];
  hideTitle?: boolean;
}

const ChartTooltip = ({ active, payload }: RechartsTooltipProps) => {
  if (!active || !payload?.length) return null;
  // eslint-disable-next-line no-restricted-syntax
  const p = payload[0].payload as unknown as SentimentSegment;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md max-w-xs">
      <div className="font-semibold">
        {formatTimestamp(p.start_sec)} → {formatTimestamp(p.end_sec)}
      </div>
      <div className="text-muted-foreground capitalize">
        {p.speaker} · score {p.score.toFixed(2)}
      </div>
      {p.excerpt && <div className="mt-1 italic line-clamp-3">"{p.excerpt}"</div>}
    </div>
  );
};

export const SentimentTimelineChart = ({
  recordingId,
  currentTime,
  onSeek,
  moments,
  intents = [],
  hideTitle = false,
}: Props) => {
  const { data: mencoes } = useCompetitorMentions(recordingId);
  const { data: timeline, isLoading } = useSentimentTimeline(recordingId);
  const analyze = useAnalyzeSentiment();
  const [selectedShift, setSelectedShift] = useState<{
    start_sec: number;
    text?: string;
  } | null>(null);

  const shifts = useMemo(() => (timeline ? detectShifts(timeline) : []), [timeline]);

  const handleClick = (e: { activeLabel?: string | number | undefined }) => {
    const seg = timeline?.find(s => s.start_sec === Math.round(Number(e.activeLabel)));
    if (seg) {
      if (onSeek) onSeek(seg.start_sec);
      const shift = shifts.find(s => Math.abs(s.start_sec - seg.start_sec) < 5);
      if (shift) {
        setSelectedShift({ start_sec: shift.start_sec, text: seg.excerpt ?? undefined });
      }
    }
  };

  return (
    <Card
      className={cn(
        'glass overflow-hidden',
        hideTitle && 'border-none bg-transparent shadow-none'
      )}
    >
      {!hideTitle && (
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-section-title text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Curva de sentimento
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => analyze.mutate(recordingId)}
            disabled={analyze.isPending}
            className="gap-1.5 h-7 text-xs"
          >
            <Sparkles className="h-3 w-3" />
            {analyze.isPending
              ? 'Analisando...'
              : timeline?.length
                ? 'Reanalisar'
                : 'Analisar'}
          </Button>
        </CardHeader>
      )}
      <CardContent className={cn(hideTitle && 'p-0')}>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : !timeline?.length ? (
          <div className="text-center py-8 text-muted-foreground text-xs border border-dashed rounded-lg">
            Sem curva ainda. Clique em "Analisar" para gerar.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart
              data={timeline}
              onClick={handleClick}
              margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="sentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="hsl(var(--status-success))"
                    stopOpacity={0.55}
                  />
                  <stop
                    offset="50%"
                    stopColor="hsl(var(--muted-foreground))"
                    stopOpacity={0.15}
                  />
                  <stop
                    offset="100%"
                    stopColor="hsl(var(--destructive))"
                    stopOpacity={0.55}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="start_sec"
                tickFormatter={v => formatTimestamp(Number(v))}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
              />
              <YAxis
                domain={[-1, 1]}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
              />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine y={0} stroke="hsl(var(--border))" />
              <Area
                type="monotone"
                dataKey="score"
                stroke="hsl(var(--primary))"
                fill="url(#sentGrad)"
                strokeWidth={2}
                isAnimationActive={false}
              />
              {typeof currentTime === 'number' && currentTime > 0 && (
                <ReferenceLine
                  x={currentTime}
                  stroke="hsl(var(--primary))"
                  strokeDasharray="2 2"
                />
              )}
              {shifts.map((s, i) => (
                <ReferenceDot
                  key={i}
                  x={s.start_sec}
                  y={s.to}
                  r={5}
                  fill="hsl(var(--primary))"
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                />
              ))}
              {(moments ?? [])
                .filter(m => m.severity === 'high' || m.severity === 'critical')
                .map(m => (
                  <ReferenceLine
                    key={m.id}
                    x={m.timestamp_sec}
                    stroke={severityHexColor(m.severity)}
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                ))}
              {/* Intent sem instante (objecao, que nao tem timestamp no banco)
                  nao tem onde ser plotada: antes entrava num ponto inventado. */}
              {intents
                .filter(
                  (intent): intent is typeof intent & { timestamp_sec: number } =>
                    intent.timestamp_sec !== null
                )
                .map((intent, i) => (
                  <ReferenceDot
                    key={`intent-${i}`}
                    x={intent.timestamp_sec}
                    y={0.5} // High up to avoid clashing with sentiment
                    r={4}
                    fill="hsl(var(--primary))"
                    stroke="hsl(var(--background))"
                    strokeWidth={1}
                  />
                ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
        {!!timeline?.length && <ResumoSentimentoLigacao recordingId={recordingId} />}
        <AnimatePresence>
          {selectedShift && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-3 rounded-lg bg-destructive/5 border border-destructive/20"
            >
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="size-4 text-destructive" />
                <span className="text-[10px] font-black uppercase tracking-widest text-destructive">
                  Sentimento Shift Detectado
                </span>
              </div>
              <p className="text-xs italic text-muted-foreground mb-3 leading-relaxed">
                "
                {selectedShift.text ||
                  'Ponto de inflexão na conversa detectado. Possível sinal de atrito ou mudança de interesse.'}
                "
              </p>

              {/* O battle card sai da mencao real a concorrente nesta
                  gravacao. Sem mencao com battle_card_id, nao ha cartao a
                  sugerir — e nao se inventa um id. */}
              {(() => {
                const sugestao = escolherBattleCard(
                  mencoes,
                  selectedShift.start_sec ?? null
                );
                return sugestao ? (
                  <BattleCardSuggestion
                    battleCardId={sugestao.battleCardId}
                    competitorName={sugestao.competitorName}
                  />
                ) : null;
              })()}
            </motion.div>
          )}
        </AnimatePresence>

        {shifts.length > 0 && !selectedShift && (
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-[9px] px-1 py-0 h-4 border-primary/30 text-primary"
            >
              {shifts.length}
            </Badge>
            Virada{shifts.length === 1 ? '' : 's'} de sentimento detectada
            {shifts.length === 1 ? '' : 's'}. Clique para analisar.
          </div>
        )}
      </CardContent>
    </Card>
  );
};
