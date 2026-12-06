import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Deal, PipelineStageConfig } from '@/hooks/usePipeline';
import type { ProbabilitySource } from '@/hooks/useDealProbability';
import { DealCard } from './DealCard';
import { cn } from '@/lib/utils';
import { ICPData } from '@/hooks/useICPData';
import type { DealStakeholderSummary } from '@/hooks/pipeline/useDealCardContext';
import { Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

import { formatBRLCompact } from '@/lib/money';
interface DealProbability {
  probability: number;
  factors: string[];
  source?: ProbabilitySource;
}

interface LeadScoreData {
  score: number;
  category: 'hot' | 'warm' | 'cold';
  factors: string[];
}

interface ActiveCadenceInfo {
  cadenceName: string;
  currentStep: number;
  status: 'active' | 'paused';
}

interface PipelineColumnProps {
  stage: PipelineStageConfig;
  deals: Deal[];
  probabilities?: Record<string, DealProbability>;
  leadScores?: Record<string, LeadScoreData>;
  activeCadences?: Record<string, ActiveCadenceInfo>;
  icpByClientName?: Map<string, ICPData>;
  stakeholdersBySale?: Record<string, DealStakeholderSummary[]>;
  clientPhones?: Record<string, string>;
  showFunnelLayer?: boolean; // Etapa 7
  conversionRate?: number; // Etapa 7
  /** Ids selecionados no modo de transferência em massa. */
  selectedIds?: Set<string>;
  onToggleSelect?: (dealId: string) => void;
}

export const PipelineColumn = ({
  stage,
  deals,
  probabilities,
  leadScores,
  activeCadences,
  icpByClientName,
  stakeholdersBySale,
  clientPhones,
  showFunnelLayer,
  conversionRate,
  selectedIds,
  onToggleSelect,
}: PipelineColumnProps) => {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
  });

  const avgScore = useMemo(() => {
    if (deals.length === 0) return 0;
    const validDeals = deals.filter(d => leadScores?.[d.id]?.score);
    if (validDeals.length === 0) return 50;
    const sum = validDeals.reduce((s, d) => s + (leadScores?.[d.id]?.score || 0), 0);
    return sum / validDeals.length;
  }, [deals, leadScores]);

  const totalValue = deals.reduce((sum, deal) => sum + deal.amount, 0);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex flex-col min-w-[300px] max-w-[320px] 2xl:min-w-0 2xl:max-w-none rounded-2xl transition-all duration-500 snap-center h-full relative',
        'bg-linear-to-b from-card/40 to-background/20 backdrop-blur-sm border border-border/20',
        // Etapa 3: Heatmap Glow
        avgScore > 75
          ? 'shadow-[0_0_30px_rgba(16,185,129,0.05)]'
          : avgScore < 40
            ? 'shadow-[0_0_30px_rgba(239,68,68,0.05)]'
            : '',
        'hover:shadow-2xl hover:shadow-primary/5',
        // Etapa 5: Smart Column Transitions
        isOver
          ? 'ring-2 ring-primary ring-offset-4 ring-offset-background scale-[1.03] shadow-2xl shadow-primary/20 z-10 bg-primary/5'
          : 'hover:border-primary/10'
      )}
    >
      {/* Column Header */}
      <div className="relative rounded-t-2xl p-5 border-b border-border/10 overflow-hidden group">
        {/* Etapa 3: Heatmap Background Overlay */}
        <div
          className={cn(
            'absolute inset-0 opacity-10 transition-opacity duration-700 pointer-events-none',
            avgScore > 75 ? 'bg-emerald-500' : avgScore < 40 ? 'bg-red-500' : 'bg-primary'
          )}
        />

        {/* Etapa 7: Funnel Overlay */}
        {showFunnelLayer && conversionRate !== undefined && (
          <div className="absolute top-0 right-0 p-2 z-10">
            <Badge
              variant="outline"
              className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[9px] font-black"
            >
              {conversionRate}% CONV
            </Badge>
          </div>
        )}
        {/* Animated accent line */}
        <div
          className={cn(
            'absolute bottom-0 left-0 h-1 transition-all duration-500',
            isOver ? 'w-full' : 'w-1/3',
            stage.color.replace('bg-', 'bg-')
          )}
        />

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-3 h-3 rounded-full shadow-[0_0_12px_rgba(var(--primary-rgb),0.5)] ring-2 ring-background animate-pulse',
                stage.color
              )}
            />
            <h3 className="font-display font-black text-xs uppercase tracking-widest italic group-hover:text-primary transition-colors">
              {stage.label}
            </h3>
          </div>
          <span className="text-[10px] font-black px-3 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 shadow-sm group-hover:scale-110 transition-transform">
            {deals.length}
          </span>
        </div>
        <p className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-tighter">
          VOL:{' '}
          <span className="font-display font-black text-foreground">
            {formatBRLCompact(totalValue)}
          </span>
        </p>
      </div>

      {/* Column Content */}
      <div
        className={cn(
          'flex-1 p-2.5 space-y-2.5 min-h-[400px] rounded-b-xl transition-all duration-300 border-x border-b border-transparent',
          isOver ? 'bg-primary/10 border-primary/30' : 'bg-muted/20 dark:bg-muted/10'
        )}
      >
        <SortableContext
          items={deals.map(d => d.id)}
          strategy={verticalListSortingStrategy}
        >
          {deals.length === 0 ? (
            // Etapa 7: Empty Stage Gamification
            <div className="flex flex-col items-center justify-center min-h-[160px] border-2 border-dashed border-primary/20 rounded-2xl bg-linear-to-b from-primary/5 to-transparent transition-all hover:border-primary/40 group/empty">
              <div className="p-4 rounded-full bg-primary/10 mb-3 group-hover/empty:scale-110 transition-transform">
                <Target className="h-6 w-6 text-primary/40" />
              </div>
              <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest text-center px-4">
                Fome de Leads? <br />
                <span className="text-primary">Prospecção Ativa Agora</span>
              </p>
            </div>
          ) : (
            deals.map(deal => (
              <DealCard
                key={deal.id}
                deal={deal}
                probability={probabilities?.[deal.id]}
                leadScore={leadScores?.[deal.id]}
                activeCadence={activeCadences?.[deal.id]}
                icpData={
                  icpByClientName?.get(deal.client_name.toLowerCase()) as
                    { is_icp_match: boolean; grupo_nicho?: string } | undefined
                }
                stakeholders={stakeholdersBySale?.[deal.id]}
                clientPhone={deal.client_id ? clientPhones?.[deal.client_id] : undefined}
                isSelected={selectedIds?.has(deal.id) ?? false}
                onToggleSelect={onToggleSelect}
              />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
};
