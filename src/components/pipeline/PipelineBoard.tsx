import { useState, useMemo, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';
import { MotivoDePerdaDialog } from './MotivoDePerdaDialog';

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import {
  usePipelineDeals,
  useMoveDeal,
  PIPELINE_STAGES,
  Deal,
  PipelineStageId,
} from '@/hooks/usePipeline';
import {
  usePipelines,
  usePipelineStages,
  usePipelineDealsByPipeline,
  useMoveDealMultiPipeline,
  PipelineDeal,
} from '@/hooks/useMultiplePipelines';
import { PipelineColumn } from './PipelineColumn';
import { PipelineSelector } from './PipelineSelector';
import { PipelineHealthScore } from './PipelineHealthScore';
import { DealCard } from './DealCard';
import { BulkStageBar } from './BulkStageBar';
import { useBulkTransitionSales } from '@/hooks/useBulkTransitionSales';
import { Skeleton } from '@/components/ui/skeleton';
import {
  RefreshCw,
  Zap,
  TrendingUp,
  Sparkles,
  Filter,
  Database,
  CheckSquare,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip';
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
const DEFAULT_PIPELINE_ID = '00000000-0000-0000-0000-000000000001';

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
  const bulkTransition = useBulkTransitionSales();

  // Etapa 8: Bulk Operations Mode — seleção múltipla para mover de etapa em lote.
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(() => new Set());

  const toggleSelect = (dealId: string) => {
    setSelectedDealIds(prev => {
      const next = new Set(prev);
      if (next.has(dealId)) next.delete(dealId);
      else next.add(dealId);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedDealIds(new Set());
    setSelectionMode(false);
  };

  const aplicarTransferencia = (stageId: string) => {
    bulkTransition.mutate(
      {
        saleIds: Array.from(selectedDealIds),
        newStage: stageId as PipelineStageId,
      },
      { onSettled: () => setSelectedDealIds(new Set()) }
    );
  };
  /**
   * Negócio que acabou de ir para "Perdido" e ainda não tem motivo.
   *
   * Até aqui, arrastar o cartão para "Perdido" chamava transition_sale_status e
   * mais nada: nenhuma tela do sistema perguntava o motivo. Medido em produção
   * em 02/12/2026 — 275 vendas perdidas, ZERO com loss_reason, competitor_name
   * ou notes — e por isso as 500 linhas de win_loss_analyses são todas o
   * literal de fallback ("Não informado"/"Não classificado"), deixando o módulo
   * de win/loss inteiro sem o que mostrar.
   */
  const [perdaPendente, setPerdaPendente] = useState<{
    id: string;
    nome: string;
    notes?: string | null;
  } | null>(null);

  const isDefaultPipeline = selectedPipelineId === DEFAULT_PIPELINE_ID;
  const isLoading =
    pipelinesLoading ||
    stagesLoading ||
    (isDefaultPipeline ? legacyLoading : multiDealsLoading);
  const isRefetching = isDefaultPipeline ? legacyRefetching : multiRefetching;

  // Current stages to render
  const currentStages = useMemo(() => {
    if (isDefaultPipeline) {
      // Probabilidade do pipeline padrão vem da fonte única stage_probabilities
      // (fração 0-1 → percentual 0-100); o valor em PIPELINE_STAGES é fallback.
      return PIPELINE_STAGES.map(s => ({
        ...s,
        probability:
          stageProbabilities?.[s.id] !== undefined
            ? Math.round(stageProbabilities[s.id]! * 100)
            : s.probability,
      }));
    }
    return (dynamicStages || []).map(s => ({
      id: s.name as PipelineStageId,
      label: s.label,
      color: s.color,
      order: s.stage_order,
      probability: s.probability,
    }));
  }, [isDefaultPipeline, dynamicStages, stageProbabilities]);

  // Current deals grouped by stage
  const currentDealsByStage = useMemo(() => {
    if (isDefaultPipeline) return dealsByStage;
    if (!multiDealsByStage) return undefined;
    // Convert PipelineDeal to Deal shape
    const result: Record<string, Deal[]> = {};
    for (const [stageName, deals] of Object.entries(multiDealsByStage)) {
      result[stageName] = deals.map(d => ({
        id: d.id,
        client_id: d.client_id,
        client_name: d.client_name,
        product_name: d.product_name,
        amount: d.amount,
        status: d.status,
        category: d.category,
        salesperson_id: d.salesperson_id,
        sdr_id: (d as PipelineDeal & { sdr_id?: string | null }).sdr_id || null,
        source: d.source,
        created_at: d.created_at,
        updated_at: d.updated_at,
      }));
    }
    return result;
  }, [isDefaultPipeline, dealsByStage, multiDealsByStage]);

  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);

  const allDealIds = useMemo(() => {
    if (!currentDealsByStage) return [];
    return currentStages.flatMap(stage =>
      (currentDealsByStage[stage.id] || []).map(deal => deal.id)
    );
  }, [currentDealsByStage, currentStages]);

  const allClientIds = useMemo(() => {
    if (!currentDealsByStage) return [];
    const ids = new Set<string>();
    for (const stage of currentStages) {
      for (const deal of currentDealsByStage[stage.id] || []) {
        if (deal.client_id) ids.add(deal.client_id);
      }
    }
    return [...ids];
  }, [currentDealsByStage, currentStages]);

  const { data: stakeholdersBySale } = useStakeholdersBySaleIds(allDealIds);
  const { data: clientPhones } = useClientPhonesByIds(allClientIds);

  const { data: rawProbabilities } = useDealProbabilities();
  const { data: leadScoresData } = useLeadScores();
  const { data: activeCadences } = useActiveCadencesBySaleIds(allDealIds);
  const { data: icpByClientName } = useICPByClientName();
  const calculateScores = useCalculateLeadScores();

  const probabilities = useMemo(() => {
    if (!rawProbabilities) return undefined;
    const mapped: Record<
      string,
      { probability: number; factors: string[]; source: 'servidor' | 'estimativa' }
    > = {};
    for (const [id, prob] of Object.entries(rawProbabilities)) {
      mapped[id] = { probability: prob.probability, factors: [], source: prob.source };
    }
    return mapped;
  }, [rawProbabilities]);

  const leadScores = useMemo(() => {
    if (!leadScoresData || !Array.isArray(leadScoresData)) return undefined;
    const mapped: Record<
      string,
      { score: number; category: 'hot' | 'warm' | 'cold'; factors: string[] }
    > = {};
    for (const lead of leadScoresData) {
      mapped[lead.id] = {
        score: lead.score,
        category: lead.category.toLowerCase() as 'hot' | 'warm' | 'cold',
        factors: Object.entries(lead.factors).map(([k, v]) => `${k}: ${v}`),
      };
    }
    return mapped;
  }, [leadScoresData]);

  // Etapa 7b: filtro "Alta Prioridade" — mostra só os deals que o score de
  // lead classificou como 'hot'. O dado já está carregado em leadScores; sem
  // ele o filtro esvaziaria o quadro, por isso o botão fica desabilitado até
  // os scores chegarem.
  const [soAltaPrioridade, setSoAltaPrioridade] = useState(false);

  const dealsExibidosPorEtapa = useMemo(() => {
    if (!currentDealsByStage) return currentDealsByStage;
    if (!soAltaPrioridade || !leadScores) return currentDealsByStage;
    const filtrado: Record<string, Deal[]> = {};
    for (const [etapa, deals] of Object.entries(currentDealsByStage)) {
      filtrado[etapa] = deals.filter(d => leadScores[d.id]?.category === 'hot');
    }
    return filtrado;
  }, [currentDealsByStage, soAltaPrioridade, leadScores]);

  useEffect(() => {
    if (isDefaultPipeline && allDealIds.length > 0 && !leadScoresData) {
      calculateScores.mutate(allDealIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- omite calculateScores: o objeto de useMutation troca de identidade a cada render; o gatilho sao as deps de dado (allDealIds, leadScoresData, isDefaultPipeline)
  }, [allDealIds, leadScoresData, isDefaultPipeline]);

  // KeyboardSensor junto do PointerSensor: sem ele, mover negócio de etapa só
  // funciona com mouse — e mover negócio de etapa é a ação central do pipeline.
  // O cartão já é alcançável e se anuncia (DealCard.tsx:137 espalha os
  // `attributes` do useSortable, que trazem role e tabIndex); faltava o sensor
  // para o Espaço pegar e as setas moverem. Mesmo par já usado em
  // TaskQueue.tsx:84-85, PlaybookCard.tsx:50-51 e DashboardLayoutEditor.
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const dealId = event.active.id as string;
    for (const stage of currentStages) {
      const deal = currentDealsByStage?.[stage.id]?.find(d => d.id === dealId);
      if (deal) {
        setActiveDeal(deal);
        break;
      }
    }
  };

  /**
   * Único ponto de transição de etapa do board.
   *
   * Os quatro pontos de `moveDeal`/`moveDealMulti` passaram a chamar daqui
   * porque o registro de perda precisa de UM lugar para disparar — repetir a
   * abertura do diálogo em quatro lugares é como ele acabaria esquecido no
   * próximo que fosse acrescentado.
   */
  const moverDeal = (
    dealId: string,
    stageId: string,
    expectedVersion: number | undefined,
    negocio?: { client_name?: string; product_name?: string; notes?: string | null }
  ) => {
    if (isDefaultPipeline) {
      moveDeal.mutate({
        dealId,
        newStage: stageId as PipelineStageId,
        expectedVersion,
      });
    } else {
      moveDealMulti.mutate({
        dealId,
        newStage: stageId,
        pipelineId: selectedPipelineId,
        expectedVersion,
      });
    }
    if (stageId === 'lost') {
      setPerdaPendente({
        id: dealId,
        nome: negocio?.client_name || negocio?.product_name || '',
        notes: negocio?.notes ?? null,
      });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over) return;

    const dealId = active.id as string;
    const overId = over.id as string;
    const targetStage = currentStages.find(s => s.id === overId);

    if (targetStage) {
      // Etapa 10: Victory Celebration
      if (targetStage.id === 'won') {
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        const randomInRange = (min: number, max: number) =>
          Math.random() * (max - min) + min;

        const interval: ReturnType<typeof setInterval> = setInterval(function () {
          const timeLeft = animationEnd - Date.now();
          if (timeLeft <= 0) return clearInterval(interval);
          const particleCount = 50 * (timeLeft / duration);
          confetti(
            Object.assign({}, defaults, {
              particleCount,
              origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
            })
          );
          confetti(
            Object.assign({}, defaults, {
              particleCount,
              origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
            })
          );
        }, 250);
      }

      let currentStageId: string | null = null;
      let draggedVersion: number | undefined;
      let draggedDeal: Deal | undefined;
      for (const stage of currentStages) {
        const dragged = currentDealsByStage?.[stage.id]?.find(d => d.id === dealId);
        if (dragged) {
          currentStageId = stage.id;
          draggedVersion = dragged.version;
          draggedDeal = dragged;
          break;
        }
      }
      if (currentStageId && currentStageId !== targetStage.id) {
        moverDeal(dealId, targetStage.id, draggedVersion, draggedDeal);
      }
    } else {
      for (const stage of currentStages) {
        const dealInStage = currentDealsByStage?.[stage.id]?.find(d => d.id === overId);
        if (dealInStage) {
          // O negócio arrastado é o `dealId`; o `dealInStage` só indica a etapa
          // de destino, então o nome e a nota saem do arrastado.
          const arrastado = currentDealsByStage?.[stage.id]?.find(d => d.id === dealId);
          moverDeal(dealId, stage.id, dealInStage.version, arrastado);
          return;
        }
      }
    }
  };

  const handleRefetch = () => {
    if (isDefaultPipeline) legacyRefetch();
    else multiRefetch();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2 mb-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-10 w-28 rounded-lg" />
          ))}
        </div>
        <div className="flex items-center justify-between p-4 rounded-xl glass border border-border/40">
          <div className="flex gap-6">
            <Skeleton className="h-12 w-28" />
            <Skeleton className="h-12 w-36" />
          </div>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="min-w-[280px]">
              <Skeleton className="h-20 rounded-t-xl" />
              <div className="space-y-2 p-2 bg-muted/20 rounded-b-xl">
                <Skeleton className="h-24 rounded-lg" />
                <Skeleton className="h-24 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Etapa 2: Pipeline Liquidity & Weighted Forecast + Simulator (Etapa 6)
  const weightedTotalValue = currentStages.reduce((sum, stage) => {
    const stageValue =
      (currentDealsByStage?.[stage.id]?.reduce((s, d) => s + d.amount, 0) || 0) *
      (1 + ticketSimulation / 100);
    return sum + stageValue * (stage.probability / 100);
  }, 0);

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
            disabled={!leadScores}
            aria-pressed={soAltaPrioridade}
            title={
              leadScores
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
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-primary"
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
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-11 px-5 rounded-xl border-border/40 bg-muted/20 text-[10px] font-black uppercase tracking-widest hover:border-primary/50 transition-all duration-300',
                selectionMode && 'border-primary bg-primary/10 text-primary'
              )}
              onClick={() => {
                if (selectionMode) clearSelection();
                else setSelectionMode(true);
              }}
              aria-pressed={selectionMode}
              title="Seleciona várias vendas para mover de etapa de uma vez"
            >
              <CheckSquare className="h-3.5 w-3.5 mr-2" />
              {selectionMode ? 'Sair da seleção' : 'Selecionar'}
            </Button>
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
        {selectionMode && (
          <BulkStageBar
            selectedCount={selectedDealIds.size}
            stages={currentStages}
            isPending={bulkTransition.isPending}
            onApply={aplicarTransferencia}
            onClear={clearSelection}
          />
        )}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory md:snap-none 2xl:grid 2xl:grid-cols-7 2xl:overflow-x-visible">
            {currentStages.map((stage, index) => {
              const nextStage = currentStages[index + 1];
              const dealsInThisStage = currentDealsByStage?.[stage.id]?.length || 0;
              const dealsInNextStage = nextStage
                ? currentDealsByStage?.[nextStage.id]?.length || 0
                : 0;
              const conversionRate =
                dealsInThisStage > 0
                  ? Math.round(
                      (dealsInNextStage / (dealsInThisStage + dealsInNextStage)) * 100
                    )
                  : 0;

              return (
                <div key={stage.id} className="2xl:min-w-0">
                  <PipelineColumn
                    stage={stage}
                    deals={dealsExibidosPorEtapa?.[stage.id] || []}
                    probabilities={isDefaultPipeline ? probabilities : undefined}
                    leadScores={isDefaultPipeline ? leadScores : undefined}
                    activeCadences={isDefaultPipeline ? activeCadences : undefined}
                    icpByClientName={isDefaultPipeline ? icpByClientName : undefined}
                    stakeholdersBySale={stakeholdersBySale}
                    clientPhones={clientPhones}
                    showFunnelLayer={showFunnelLayer}
                    conversionRate={conversionRate}
                    selectedIds={selectionMode ? selectedDealIds : undefined}
                    onToggleSelect={selectionMode ? toggleSelect : undefined}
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
                  probability={probabilities?.[activeDeal.id]}
                  leadScore={leadScores?.[activeDeal.id]}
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
          </DragOverlay>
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
