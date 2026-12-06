import { useDeferredValue, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RacePanelEmptyState } from './RacePanelEmptyState';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Flag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { RaceLeaderboardEntry } from '@/hooks/race/useRaceLeaderboard';
import { useRacePredictions } from '@/hooks/race/useRacePredictions';
import { useRaceRivalries } from '@/hooks/race/useRaceRivalries';
import { NextGoalPanel } from './NextGoalPanel';
import { PredictedRankBadge } from './PredictedRankBadge';
import { RankBadge } from './RankBadge';
import { RivalryBadge } from './RivalryBadge';
import { TeamLeaderboard } from './TeamLeaderboard';
import { MyRivalCard } from './MyRivalCard';
import { cn } from '@/lib/utils';

import { formatBRL } from '@/lib/money';
interface Props {
  entries: RaceLeaderboardEntry[];
  goalAmount: number;
  currentUserSalespersonId?: string;
  currentUserCarId?: string;
  seasonId?: string;
  seasonStart?: string;
  seasonEnd?: string;
}

function fmt(n: number) {
  return formatBRL(n);
}

export function RaceLeaderboardSidebar({
  entries,
  goalAmount,
  currentUserSalespersonId,
  currentUserCarId,
  seasonId,
  seasonStart,
  seasonEnd,
}: Props) {
  // useDeferredValue: suaviza updates em massa (ex: realtime burst de 20+ entries).
  // O ranking pode renderizar com 1 frame de atraso para manter UI responsiva.
  const deferredEntries = useDeferredValue(entries);
  const leader = deferredEntries[0];
  const predictions = useRacePredictions(deferredEntries, {
    start_date: seasonStart,
    end_date: seasonEnd,
  });
  const [hoveredRivalId, setHoveredRivalId] = useState<string | null>(null);
  // race_rivalries_view estava sem leitor e o RivalryBadge sem quem o
  // renderizasse: quem disputa posicao com quem nao aparecia em lugar nenhum.
  const { data: rivalidades } = useRaceRivalries(seasonId);
  const nomePorVendedor = new Map(
    deferredEntries.map(e => [e.salesperson_id, e.salesperson_name])
  );

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 space-y-3">
        {currentUserSalespersonId && (
          <NextGoalPanel
            entries={entries}
            currentUserSalespersonId={currentUserSalespersonId}
            goalAmount={goalAmount}
            seasonStart={seasonStart}
            seasonEnd={seasonEnd}
          />
        )}
        <MyRivalCard
          seasonId={seasonId}
          myCarId={currentUserCarId}
          entries={entries}
          onHoverRival={setHoveredRivalId}
        />
        <TeamLeaderboard seasonId={seasonId} />
        <CardTitle className="text-section-title flex items-center gap-2">
          <Flag className="w-5 h-5 text-primary" />
          Ranking Champions
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-2">
        <AnimatePresence>
          {deferredEntries.map((e, i) => {
            const gap =
              leader && i > 0 ? Number(leader.total_sales) - Number(e.total_sales) : 0;
            const rivalidade = rivalidades?.get(e.salesperson_id);
            return (
              <motion.div
                key={e.car_id}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                className={cn(
                  'flex items-center gap-3 p-2 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors',
                  hoveredRivalId === e.car_id &&
                    'ring-2 ring-warning ring-offset-1 ring-offset-background outline-dashed outline-2 outline-warning/60'
                )}
              >
                <RankBadge rank={i + 1} size="md" />
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border-2"
                  style={{
                    background: e.primary_color,
                    color: e.secondary_color,
                    borderColor: e.secondary_color,
                  }}
                >
                  {e.car_number}
                </div>
                <Avatar className="w-8 h-8">
                  <AvatarImage src={e.avatar_url ?? undefined} />
                  <AvatarFallback>{e.salesperson_name?.[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline gap-1">
                    <p className="text-sm font-semibold truncate">{e.salesperson_name}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      {rivalidade && (
                        <RivalryBadge
                          swapCount={rivalidade.swapCount}
                          rivalName={nomePorVendedor.get(rivalidade.rivalId)}
                        />
                      )}
                      <PredictedRankBadge
                        prediction={predictions.get(e.salesperson_id)}
                      />
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {Math.round(Number(e.progress) * 100)}%
                      </span>
                    </div>
                  </div>
                  <Progress value={Number(e.progress) * 100} className="h-1.5 mt-1" />
                  <div className="flex justify-between mt-0.5">
                    <span className="text-[10px] text-muted-foreground">
                      {fmt(Number(e.total_sales))}
                    </span>
                    {gap > 0 && (
                      <span className="text-[10px] text-destructive">-{fmt(gap)}</span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {deferredEntries.length === 0 && (
          <RacePanelEmptyState
            variant="no-cars"
            description="Aguarde o início da temporada ou peça ao admin para configurar pilotos."
          />
        )}
        {goalAmount > 0 && (
          <div className="pt-3 mt-3 border-t text-center text-xs text-muted-foreground">
            Meta da temporada: <strong>{fmt(goalAmount)}</strong>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
