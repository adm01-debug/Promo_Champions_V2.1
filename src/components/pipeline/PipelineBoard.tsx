import { useState, useEffect } from 'react';
import { useBoardDeals } from './useBoardDeals';
import { cn } from '@/lib/utils';
import { MotivoDePerdaDialog } from './MotivoDePerdaDialog';

import { DndContext, DragOverlay, closestCorners } from '@dnd-kit/core';
import { useBoardInteractions } from './useBoardInteractions';
import { DEFAULT_PIPELINE_ID, useMoverDeal } from './useMoverDeal';
import { useBoardForecast } from './useBoardForecast';
import { mapLeadScores } from './forecast';
import { BoardSkeleton } from './useBoardSkeleton';
import { usePipelineDeals, useMoveDeal } from '@/hooks/usePipeline';
import {
  usePipelines,
  usePipelineStages,
  usePipelineDealsByPipeline,
  useMoveDealMultiPipeline,
} from '@/hooks/useMultiplePipelines';
import { PipelineColumn } from './PipelineColumn';
import { PipelineSelector } from './PipelineSelector';
import { PipelineHealthScore } from './PipelineHealthScore';
import { DealCard } from './DealCard';
import { BulkSelectionBar, SelectionToggleButton } from './BulkSelectionControls';
import { useBulkSelection } from '@/hooks/useBulkTransitionSales';
import { useMotivoDePerda } from '@/hooks/useMotivoDePerda';
import { BoardShortcut } from './BoardShortcut';
import { RefreshCw, Zap, TrendingUp, Sparkles, Filter, Database } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { useDealProbabilities } from '@/hooks/useDealProbability';
import { useLeadScores, useCalculateLeadScores } from '@/hooks/useLeadScoring';
import { useActiveCadencesBySaleIds } from '@/hooks/useCadences';
import { useICPByClientName } from '@/hooks/useICPData';
import { useStageProbabilities } from '@/hooks/useStageProbabilities';
import {
  useWeeklyWonDeals,
  WEEKLY_WON_DEALS_WINDOW_DAYS,
} from '@/hooks/pipeline/useWeeklyWonDeals';
import {
  useClientPhonesByIds,
  useStakeholdersBySaleIds,
} from '@/hooks/pipeline/useDealCardContext';

import { formatBRLCompact } from '@/lib/money';
// Fora do componente para não somar ao teto de complexidade (lint:complexity, máx. 20).
const formatWeeklyWonDeals = (n: number | undefined) =>
  n === undefined ? '—' : `${n} ${n === 1 ? 'Deal' : 'Deals'}`;
const phoneForClient = (
  phones: Record<string, string> | undefined,
  clientId: string | null | undefined
) => (clientId ? phones?.[clientId] : undefined);

export const PipelineBoard = () => {
  const [selectedPipelineId, setSelectedPipelineId] =
    useState<string>(DEFAULT_PIPELINE_ID);
  const [ticketSimulation, setTicketSimulation] = useState(0); // Etapa 6: Simulator
  const [showFunnelLayer, setShowFunnelLayer] = useState(false); // Etapa 7: Funnel Layer

  // Multi-pipeline data
  const { data: pipelines, isLoading: pipelinesLoading } = usePipelines();
  const { data: dynamicStages, isLoading: stagesLoading } =
    usePipelineStages(selectedPipelineId);
  const { data: stageProbabilities } = useStageProbabilities();
  const { data: weeklyWonDeals, isError: weeklyWonError } = useWeeklyWonDeals();
  const {
    data: multiDealsByStage,
    isLoading: multiDealsLoading,
    refetch: multiRefetch,
    isRefetching: multiRefetching,
  } = usePipelineDealsByPipeline(selectedPipelineId, dynamicStages || []);
  const moveDealMulti = useMoveDealMultiPipeline();

  // Legacy data for default pipeline (for probabilities, scores, etc.)
  const {
    data: dealsByStage,
    isLoading: legacyLoading,
    refetch: legacyRefetch,
    isRefetching: legacyRefetching,
  } = usePipelineDeals();
  const moveDeal = useMoveDeal();
  // Etapa 8: Bulk Operations Mode — seleção múltipla para mover de etapa em lote.
  const bulk = useBulkSelection();
  const [perdaPendente, setPerdaPendente] = useMotivoDePerda();

  const isDefaultPipeline = selectedPipelineId === DEFAULT_PIPELINE_ID;
  const carregandoEtapas =
    stagesLoading || (isDefaultPipeline ? legacyLoading : multiDealsLoading);
  const isRefetching = isDefaultPipeline ? legacyRefetching : multiRefetching;

  const { data: rawProbabilities } = useDealProbabilities();
  const { data: leadScoresData } = useLeadScores();
  const calculateScores = useCalculateLeadScores();

  const {
    currentStages,
    currentDealsByStage,
    dealsExibidosPorEtapa,
    allDealIds,
    allClientIds,
    encontrarDeal,
    soAltaPrioridade,
    setSoAltaPrioridade,
  } = useBoardDeals({
    isDefaultPipeline,
    dynamicStages,
    stageProbabilities,
    dealsByStage,
    multiDealsByStage,
    leadScores: mapLeadScores(leadScoresData),
  });

  const { data: stakeholdersBySale } = useStakeholdersBySaleIds(allDealIds);
  const { data: clientPhones } = useClientPhonesByIds(allClientIds);

  const { data: activeCadences } = useActiveCadencesBySaleIds(allDealIds);
  const { data: icpByClientName } = useICPByClientName();

  useEffect(() => {
    if (isDefaultPipeline && allDealIds.length > 0 && !leadScoresData) {
      calculateScores.mutate(allDealIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- omite calculateScores: o objeto de useMutation troca de identidade a cada render; o gatilho sao as deps de dado (allDealIds, leadScoresData, isDefaultPipeline)
  }, [allDealIds, leadScoresData, isDefaultPipeline]);

  const moverDeal = useMoverDeal({
    pipelineId: selectedPipelineId,
    moveDeal,
    moveDealMulti,
  });

  const { activeDeal, sensors, onDragStart, onDragEnd } = useBoardInteractions({
    pipelineId: selectedPipelineId,
    moverDeal,
    encontrarDeal,
    stages: currentStages,
    dealsByStage: currentDealsByStage,
    abrirMotivo: deal =>
      setPerdaPendente({
        id: deal.id,
        nome: deal.client_name || deal.product_name || '',
        notes: null,
      }),
  });

  const handleRefetch = () => (isDefaultPipeline ? legacyRefetch : multiRefetch)();

  // Etapa 2: Pipeline Liquidity & Weighted Forecast + Simulator (Etapa 6)
  const {
    probabilities: probsEtapa,
    leadScores: scoresEtapa,
    weightedTotalValue,
    conversaoPorEtapa,
  } = useBoardForecast({
    rawProbabilities,
    leadScoresData,
    isDefaultPipeline,
    stages: currentStages,
    dealsByStage: currentDealsByStage,
    ticketSimulation,
  });

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Etapa 1: Global Health Score */}
        <PipelineHealthScore />

        {/* Etapa 9: Advanced Filter Bar (Foco Cirúrgico) */}
        <div className="flex flex-wrap items-center gap-2 p-3 bg-card/60 backdrop-blur-xl border border-border/20 rounded-2xl shadow-2xl">
          <div className="px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2">
            <Zap className="h-3 w-3" />
            Comando Estratégico
          </div>

          {/* Etapa 10: AI Semantic Search */}
          <div className="relative flex-1 max-w-sm group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Sparkles className="h-3 w-3 text-primary animate-pulse" />
            </div>
            <input
              type="text"
              placeholder="Busca Semântica IA: 'Deals de TI acima de 50k com risco'..."
              className="w-full bg-background/50 border border-border/40 rounded-xl py-2 pl-9 pr-4 text-[10px] font-medium placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary/20 transition-all group-hover:border-primary/30"
            />
          </div>

          <div className="h-6 w-px bg-border/20 mx-2" />

          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'h-8 text-[10px] font-bold uppercase tracking-tighter hover:bg-primary/5',
              soAltaPrioridade ? 'bg-primary/20' : ''
            )}
            onClick={() => setSoAltaPrioridade(!soAltaPrioridade)}
            disabled={!scoresEtapa}
            aria-pressed={soAltaPrioridade}
            title={
              scoresEtapa
                ? 'Mostra só os deals classificados como quentes pelo score de lead'
                : 'Aguardando o score de lead para poder filtrar'
            }
          >
            Alta Prioridade
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'h-8 text-[10px] font-bold uppercase tracking-tighter',
              showFunnelLayer ? 'bg-primary/20' : ''
            )}
            onClick={() => setShowFunnelLayer(!showFunnelLayer)}
          >
            <TrendingUp className="h-3 w-3 mr-1" /> Funnel Layer
          </Button>

          {/* Etapa 6: Executive Simulator Slider */}
          <div className="flex items-center gap-3 bg-card/60 px-4 py-2 rounded-2xl border border-primary/20 shadow-lg transition-all hover:border-primary/40">
            <div className="flex flex-col gap-0.5">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">
                Simular Ticket Médio
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="-50"
                  max="100"
                  value={ticketSimulation}
                  onChange={e => setTicketSimulation(parseInt(e.target.value))}
                  aria-label="Simular variação do ticket médio, em porcentagem"
                  className="w-32 h-1 bg-primary/20 rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <span
                  className={cn(
                    'text-xs font-black w-8',
                    ticketSimulation >= 0 ? 'text-emerald-500' : 'text-red-500'
                  )}
                >
                  {ticketSimulation > 0 ? '+' : ''}
                  {ticketSimulation}%
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-border/20 mx-2" />

            <div className="flex flex-col">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-primary">
                Ganho Potencial
              </span>
              <span className="text-xs font-black text-foreground">
                {formatBRLCompact(weightedTotalValue * (ticketSimulation / 100))}
              </span>
            </div>
          </div>
          <div className="flex-1" />

          {/* Etapa 7: Custom Field Orchestrator & RevOps Tools */}
          <div className="flex items-center gap-1 bg-background/40 p-1 rounded-xl border border-border/20">
            <BoardShortcut
              icon={Database}
              label="Campos Personalizados"
              hint="Campos Personalizados (Etapa 7)"
              color="hover:text-primary"
              to="/configuracoes?tab=custom-fields"
            />
            <BoardShortcut
              icon={Filter}
              label="Regras de Automação"
              hint="Regras de Automação (Etapa 2/8)"
              color="hover:text-indigo-500"
              to="/admin"
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-primary"
                  aria-label="Campos Personalizados"
                >
                  <Database className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-[10px] font-bold">
                Campos Personalizados (Etapa 7)
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-indigo-500"
                  aria-label="Regras de Automação"
                >
                  <Filter className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-[10px] font-bold">
                Regras de Automação (Etapa 2/8)
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="h-6 w-px bg-border/20 mx-2" />

          {/* Pipeline Selector */}
          <PipelineSelector
            pipelines={pipelines || []}
            selectedId={selectedPipelineId}
            onSelect={setSelectedPipelineId}
            isLoading={pipelinesLoading}
          />
        </div>

        {/* Stats Bar */}
        <div className="relative flex items-center justify-end p-6 rounded-2xl bg-linear-to-r from-card/80 via-card/40 to-background/50 backdrop-blur-xl border border-border/20 shadow-2xl overflow-hidden group">
          {/* Background glow overlay */}
          <div className="absolute -right-24 -top-24 w-64 h-64 bg-primary/5 rounded-full blur-[100px] pointer-events-none group-hover:bg-primary/10 transition-colors duration-700" />

          <div className="flex gap-12 relative z-10">
            <div className="flex items-center">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] mb-1">
                  Vendas Ganhas
                </span>
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-xl font-display font-black tracking-tighter text-primary"
                    data-testid="weekly-won-deals"
                    title={weeklyWonError ? 'Não foi possível carregar' : undefined}
                  >
                    {formatWeeklyWonDeals(weeklyWonDeals)}
                  </span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    / {WEEKLY_WON_DEALS_WINDOW_DAYS} dias
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 relative z-10">
            {isDefaultPipeline && (
              <Button
                variant="outline"
                size="sm"
                className="h-11 px-5 rounded-xl border-primary/20 bg-primary/5 text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-primary-foreground transition-all duration-300"
                onClick={() => calculateScores.mutate(allDealIds)}
                disabled={calculateScores.isPending}
              >
                <Zap
                  className={cn(
                    'h-3.5 w-3.5 mr-2',
                    calculateScores.isPending ? 'animate-pulse' : 'fill-current'
                  )}
                />
                Analisar Leads
              </Button>
            )}
            <SelectionToggleButton bulk={bulk} />
            <Button
              variant="outline"
              size="sm"
              className="h-11 px-5 rounded-xl border-border/40 bg-muted/20 text-[10px] font-black uppercase tracking-widest hover:border-primary/50 transition-all duration-300"
              onClick={handleRefetch}
              disabled={isRefetching}
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5 mr-2', isRefetching ? 'animate-spin' : '')}
              />
              Sincronizar
            </Button>
          </div>
        </div>

        {/* Kanban Board */}
        <BulkSelectionBar currentStages={currentStages} bulk={bulk} />
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory md:snap-none 2xl:grid 2xl:grid-cols-7 2xl:overflow-x-visible">
            {carregandoEtapas && <BoardSkeleton />}
            {currentStages.map((stage, index) => {
              return (
                <div key={stage.id} className="2xl:min-w-0">
                  <PipelineColumn
                    stage={stage}
                    deals={dealsExibidosPorEtapa?.[stage.id] || []}
                    probabilities={probsEtapa}
                    leadScores={scoresEtapa}
                    activeCadences={isDefaultPipeline ? activeCadences : undefined}
                    icpByClientName={isDefaultPipeline ? icpByClientName : undefined}
                    stakeholdersBySale={stakeholdersBySale}
                    clientPhones={clientPhones}
                    showFunnelLayer={showFunnelLayer}
                    conversionRate={conversaoPorEtapa[index]}
                    selectedIds={bulk.selectionProps.selectedIds}
                    onToggleSelect={bulk.selectionProps.onToggleSelect}
                  />
                </div>
              );
            })}
          </div>
          <DragOverlay>
            {activeDeal && (
              <div className="rotate-3 scale-105 shadow-2xl shadow-primary/20">
                <DealCard
                  deal={activeDeal}
                  probability={probsEtapa?.[activeDeal.id]}
                  leadScore={scoresEtapa?.[activeDeal.id]}
                  activeCadence={activeCadences?.[activeDeal.id]}
                  icpData={
                    icpByClientName?.get(activeDeal.client_name.toLowerCase()) as
                      { is_icp_match: boolean; grupo_nicho?: string } | undefined
                  }
                  stakeholders={stakeholdersBySale?.[activeDeal.id]}
                  clientPhone={phoneForClient(clientPhones, activeDeal.client_id)}
                />
              </div>
            )}
          </DragOverlay>{' '}
        </DndContext>

        {/* Única entrada de sales.loss_reason / competitor_name no sistema.
            Abre depois da transição, então fechar sem responder não trava nada. */}
        <MotivoDePerdaDialog
          negocio={perdaPendente}
          onFechar={() => setPerdaPendente(null)}
        />
      </div>
    </TooltipProvider>
  );
};
