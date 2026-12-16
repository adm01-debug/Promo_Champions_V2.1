import {
  useArchiveCadence,
  useCadences,
  useCadenceSteps,
  useRestoreCadence,
  useCadenceStats,
  Cadence as CadenceRecord,
} from '@/hooks/useCadences';
import { supabase } from '@/integrations/supabase/client';
import { Helmet } from 'react-helmet-async';
import { CreateCadenceDialog } from '@/components/cadences/CreateCadenceDialog';
import { EnrollmentRulesDialog } from '@/components/cadences/EnrollmentRulesDialog';
import { ABTestDialog } from '@/components/cadences/ABTestDialog';
import { CadenceCard } from '@/components/cadences/CadenceCard';
import { CadenceVersionHistoryDialog } from '@/components/cadences/CadenceVersionHistoryDialog';
import { CadenceStopRulesDialog } from '@/components/cadences/CadenceStopRulesDialog';
import { useDuplicateCadence } from '@/hooks/cadences/useCadenceVersions';
import { ContactRulesDialog } from '@/components/cadences/ContactRulesDialog';
import { TodaysCadenceTasks } from '@/components/cadences/TodaysCadenceTasks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  GitBranch,
  Zap,
  Clock,
  CheckCircle,
  Search,
  Filter,
  PauseCircle,
  LayoutDashboard,
  Settings2,
  FileText,
  Sparkles,
  AlertTriangle,
  Archive,
} from 'lucide-react';
import { CadenciasLoadingSkeleton } from '@/components/skeletons/PageLoadingSkeleton';
import { SkeletonTransition } from '@/components/skeletons/SkeletonTransition';
import { useState, useMemo, useEffect } from 'react';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { PageTransition } from '@/components/transitions/PageTransition';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CadenceTemplateManager } from '@/components/sales/cadence/CadenceTemplateManager';
import { ContactFrequencyRules } from '@/components/sales/cadence/ContactFrequencyRules';
import { CadenceSimulationDialog } from '@/components/sales/cadence/CadenceSimulationDialog';
import { CadenceFunnel } from '@/components/sales/cadence/CadenceFunnel';
import { CadenceReportPanel } from '@/components/sales/cadence/CadenceReportPanel';
import { CadenceFunnelConfig } from '@/components/sales/cadence/CadenceFunnelConfig';
import { LeadDetailedAuditLogs } from '@/components/sales/cadence/LeadDetailedAuditLogs';
import { CadenceAlertConfig } from '@/components/sales/cadence/CadenceAlertConfig';
import { CadenceOutcomeConfig } from '@/components/sales/cadence/CadenceOutcomeConfig';
import { RuleAuditLogs } from '@/components/sales/cadence/RuleAuditLogs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useProspectCadences } from '@/hooks/cadences/useCadenceQueries';
import { EliteCadenceAnalytics } from '@/components/sales/cadence/EliteCadenceAnalytics';
import { CadenceMetricsPanel } from '@/components/cadences/CadenceMetricsPanel';
import { ProspectCadenceControls } from '@/components/cadences/ProspectCadenceControls';

export default function Cadencias() {
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const { data: cadences, isLoading, isError, refetch } = useCadences(mostrarArquivadas);
  const { data: cadenceStats, isError: isErrorStats } = useCadenceStats();
  const archiveCadence = useArchiveCadence();
  const restoreCadence = useRestoreCadence();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const { data: allProspects, isError: isErrorProspects } = useProspectCadences();
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [cadenceToArchive, setCadenceToArchive] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Auto-process trigger
  useEffect(() => {
    let isMounted = true;
    const triggerProcess = async () => {
      try {
        await supabase.functions.invoke('process-cadence-tasks');
      } catch (error) {
        if (isMounted) console.error('Erro ao processar tarefas de cadência:', error);
      }
    };

    triggerProcess();
    return () => {
      isMounted = false;
    };
  }, []);

  const activeCadences = cadences?.filter(c => c.is_active) || [];

  const filteredCadences = useMemo(() => {
    if (!cadences) return [];
    return cadences.filter(c => {
      const matchesSearch =
        !searchTerm ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.is_active) ||
        (statusFilter === 'inactive' && !c.is_active);
      return matchesSearch && matchesStatus;
    });
  }, [cadences, searchTerm, statusFilter]);

  return (
    <PageTransition>
      <>
        <Helmet>
          <title>Cadências | Promo Champions</title>
          <meta name="description" content="Gerenciamento de cadências de prospecção" />
        </Helmet>
        <SkeletonTransition
          isLoading={isLoading}
          skeleton={<CadenciasLoadingSkeleton />}
          duration={400}
        >
          <div className="min-h-screen bg-background">
            <div className="max-w-[1600px] mx-auto p-6 lg:p-8 space-y-6">
              {/* Header */}
              <div
                className="opacity-0 animate-fade-in-up"
                style={{ animationDelay: '0ms' }}
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h1 className="text-page-title gradient-text">Gestão de Cadências</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      Crie sequências automáticas de contato para seus prospects
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
                      <Zap className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-primary">Automação</span>
                    </div>
                    <CadenceSimulationDialog />
                    <EnrollmentRulesDialog />
                    <ContactRulesDialog />
                    <ABTestDialog />
                    <CreateCadenceDialog />
                  </div>
                </div>
              </div>

              {/* Tabs System */}
              <Tabs defaultValue="monitoring" className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <TabsList className="bg-muted/50 border border-border/40 p-1">
                    <TabsTrigger
                      value="monitoring"
                      className="data-[state=active]:bg-background"
                    >
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Monitoramento
                    </TabsTrigger>
                    <TabsTrigger
                      value="elite-analytics"
                      className="data-[state=active]:bg-background"
                    >
                      <Sparkles className="h-4 w-4 mr-2 text-primary" />
                      Elite Analytics
                    </TabsTrigger>
                    <TabsTrigger
                      value="strategy"
                      className="data-[state=active]:bg-background"
                    >
                      <Settings2 className="h-4 w-4 mr-2" />
                      Estratégia e Regras
                    </TabsTrigger>
                    <TabsTrigger
                      value="templates"
                      className="data-[state=active]:bg-background"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Templates SINGU
                    </TabsTrigger>
                    <TabsTrigger
                      value="audit"
                      className="data-[state=active]:bg-background"
                    >
                      <Search className="h-4 w-4 mr-2" />
                      Auditoria por Lead
                    </TabsTrigger>
                    <TabsTrigger
                      value="rule-audit"
                      className="data-[state=active]:bg-background"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      Auditoria de Regras
                    </TabsTrigger>
                  </TabsList>

                  <div className="flex items-center gap-3">
                    <CreateCadenceDialog />
                  </div>
                </div>

                <TabsContent
                  value="monitoring"
                  className="space-y-6 animate-in fade-in-50 duration-500"
                >
                  {/* Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="glass border-border/40 hover-lift-sm">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-primary/10">
                          <GitBranch className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-metric">{activeCadences.length}</p>
                          <p className="text-xs text-muted-foreground">
                            Cadências Ativas
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="glass border-border/40 hover-lift-sm">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-info/10">
                          <Clock className="h-5 w-5 text-info" />
                        </div>
                        <div>
                          <p className="text-metric">
                            {isErrorStats ? '—' : (cadenceStats?.prospectsInCadence ?? 0)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Prospects em Cadência
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="glass border-border/40 hover-lift-sm">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-success/10">
                          <CheckCircle className="h-5 w-5 text-success" />
                        </div>
                        <div>
                          <p className="text-metric">
                            {isErrorStats
                              ? '—'
                              : (cadenceStats?.tasksCompletedToday ?? 0)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Tarefas Concluídas Hoje
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="glass border-border/40 hover-lift-sm">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-status-warning/10">
                          <PauseCircle className="h-5 w-5 text-status-warning" />
                        </div>
                        <div>
                          <p className="text-metric">
                            {isErrorStats
                              ? '—'
                              : (cadenceStats?.autoPausedLast7Days ?? 0)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Auto-pausadas (7d)
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <CadenceMetricsPanel />
                  <CadenceFunnel />

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Today's Tasks + Metrics */}
                    <div className="space-y-6">
                      <TodaysCadenceTasks />
                      <CadenceReportPanel />
                    </div>

                    {/* Cadences List */}
                    <div className="lg:col-span-2">
                      <Card className="glass border-border/40 hover-lift-sm h-full">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
                              <GitBranch className="h-4 w-4 text-primary" />
                              Suas Cadências
                            </CardTitle>
                            <Badge variant="secondary" className="text-xs">
                              {filteredCadences.length} de {cadences?.length || 0}
                            </Badge>
                          </div>
                          {/* Search & Filter */}
                          <div className="flex items-center gap-2 mt-3">
                            <div className="relative flex-1">
                              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                              <Input
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Buscar cadência..."
                                className="h-8 pl-8 text-xs bg-muted/30 border-border/50 focus:border-primary"
                              />
                            </div>
                            <Select
                              value={statusFilter}
                              onValueChange={(v: string) =>
                                setStatusFilter(v as 'all' | 'active' | 'inactive')
                              }
                            >
                              <SelectTrigger className="h-8 w-[120px] text-xs bg-muted/30 border-border/50">
                                <Filter className="h-3 w-3 mr-1" />
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="glass border-border/50">
                                <SelectItem value="all">Todas</SelectItem>
                                <SelectItem value="active">Ativas</SelectItem>
                                <SelectItem value="inactive">Inativas</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              variant={mostrarArquivadas ? 'glow' : 'outline'}
                              size="sm"
                              className="h-8 text-xs gap-1 shrink-0"
                              aria-pressed={mostrarArquivadas}
                              onClick={() => setMostrarArquivadas(v => !v)}
                              title="Mostrar também as cadências arquivadas"
                            >
                              <Archive className="h-3 w-3" />
                              Arquivadas
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          {/* Falha de leitura NAO pode virar 'Nenhuma cadencia
                              encontrada': o hook lanca em erro
                              (useCadenceQueries.ts:78) e o SDR criaria de novo
                              uma cadencia que ja existe, reinscrevendo lead e
                              disparando e-mail duplicado para o cliente. */}
                          {isError ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                              <AlertTriangle className="h-12 w-12 text-destructive/50" />
                              <p className="text-sm font-medium text-destructive">
                                Não foi possível carregar as cadências
                              </p>
                              <p className="text-xs text-muted-foreground max-w-sm">
                                A leitura falhou agora. Isso não significa que não existe
                                cadência — não crie de novo.
                              </p>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => refetch()}
                              >
                                Tentar novamente
                              </Button>
                            </div>
                          ) : filteredCadences.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                              <GitBranch className="h-12 w-12 mb-3 opacity-50" />
                              <p className="text-sm font-medium">
                                {cadences?.length === 0
                                  ? 'Nenhuma cadência criada'
                                  : 'Nenhuma cadência encontrada'}
                              </p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {filteredCadences.map(cadence => (
                                <CadenceCardWithSteps
                                  key={cadence.id}
                                  cadence={cadence}
                                  onArchive={() =>
                                    setCadenceToArchive({
                                      id: cadence.id,
                                      name: cadence.name,
                                    })
                                  }
                                  isArchiving={archiveCadence.isPending}
<<<<<<< HEAD
                                  onRestore={() =>
                                    restoreCadence.mutate(cadence.id)
                                  }
=======
                                  onRestore={() => restoreCadence.mutate(cadence.id)}
>>>>>>> origin/main
                                  isRestoring={restoreCadence.isPending}
                                />
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent
                  value="elite-analytics"
                  className="animate-in fade-in-50 duration-500"
                >
                  <EliteCadenceAnalytics />
                </TabsContent>

                <TabsContent
                  value="strategy"
                  className="space-y-6 animate-in fade-in-50 duration-500"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-6">
                      <ContactFrequencyRules />
                      <CadenceFunnelConfig />
                      <CadenceAlertConfig />
                      <CadenceOutcomeConfig />
                    </div>
                    <div className="space-y-6">
                      <Card className="glass border-border/40">
                        <CardHeader>
                          <CardTitle className="text-section-title text-sm flex items-center gap-2">
                            <Zap className="h-4 w-4 text-primary" />
                            Configurações de Automação
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <EnrollmentRulesDialog />
                          <ContactRulesDialog />
                          <ABTestDialog />
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent
                  value="audit"
                  className="space-y-6 animate-in fade-in-50 duration-500"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="glass border-border/40 lg:col-span-1">
                      <CardHeader>
                        <CardTitle className="text-section-title text-sm">
                          Selecionar Lead
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <ScrollArea className="h-[500px]">
                          <div className="p-2 space-y-1">
                            {allProspects?.map(p => (
                              <div
                                key={p.id}
                                className="space-y-2 rounded-lg p-2 hover:bg-muted/20"
                              >
                                <Button
                                  variant={
                                    selectedLeadId === p.sale_id ? 'secondary' : 'ghost'
                                  }
                                  className="w-full justify-start text-xs h-auto py-3 px-4 flex flex-col items-start gap-1 text-left"
                                  onClick={() => setSelectedLeadId(p.sale_id)}
                                >
                                  <span className="font-bold">
                                    {p.sale?.client_name ||
                                      p.client_name ||
                                      'Lead sem nome'}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    Status: {p.status} | Etapa: {p.funnel_stage}
                                  </span>
                                </Button>
                                <ProspectCadenceControls
                                  saleId={p.sale_id}
                                  status={p.status}
                                  cadenceName={p.cadence?.name}
                                  className="px-2"
                                />
                              </div>
                            ))}
                            {isErrorProspects ? (
                              <div className="p-8 text-center text-xs space-y-1">
                                <AlertTriangle className="h-6 w-6 mx-auto text-destructive/50" />
                                <p className="font-medium text-destructive">
                                  Não foi possível carregar os leads em cadência
                                </p>
                                <p className="text-muted-foreground">
                                  A leitura falhou agora — não significa lista vazia.
                                </p>
                              </div>
                            ) : (
                              (!allProspects || allProspects.length === 0) && (
                                <div className="p-8 text-center text-muted-foreground text-xs">
                                  Nenhum lead em cadência encontrado.
                                </div>
                              )
                            )}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>

                    <div className="lg:col-span-2">
                      {selectedLeadId ? (
                        <LeadDetailedAuditLogs
                          clientId={selectedLeadId}
                          clientName={
                            allProspects?.find(p => p.sale_id === selectedLeadId)?.sale
                              ?.client_name ||
                            allProspects?.find(p => p.sale_id === selectedLeadId)
                              ?.client_name ||
                            'Lead'
                          }
                        />
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center p-12 glass border border-dashed rounded-xl border-border/40 text-muted-foreground">
                          <Search className="h-12 w-12 opacity-20 mb-3" />
                          <p className="text-sm">
                            Selecione um lead para ver o histórico detalhado.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent
                  value="rule-audit"
                  className="animate-in fade-in-50 duration-500"
                >
                  <RuleAuditLogs />
                </TabsContent>

                <TabsContent
                  value="templates"
                  className="animate-in fade-in-50 duration-500"
                >
                  <CadenceTemplateManager />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </SkeletonTransition>

        <DeleteConfirmDialog
          open={!!cadenceToArchive}
          onOpenChange={open => !open && setCadenceToArchive(null)}
          onConfirm={() => {
            if (!cadenceToArchive) return;
            archiveCadence.mutate(
              { cadenceId: cadenceToArchive.id },
              { onSuccess: () => setCadenceToArchive(null) }
            );
          }}
          title="Arquivar esta cadencia?"
          description={
            cadenceToArchive
              ? `A cadencia "${cadenceToArchive.name}" sai da lista sem apagar nada: etapas, tarefas e historico dos leads ficam guardados e ela pode ser devolvida ao uso depois.`
              : ''
          }
          isDeleting={archiveCadence.isPending}
          confirmLabel="Arquivar"
          pendingLabel="Arquivando..."
          destructive={false}
        />
      </>
    </PageTransition>
  );
}

function CadenceCardWithSteps({
  cadence,
  onArchive,
  onRestore,
  isArchiving,
  isRestoring,
}: {
  cadence: CadenceRecord;
  onArchive: () => void;
  onRestore: () => void;
  isArchiving?: boolean;
  isRestoring?: boolean;
}) {
  const { data: steps } = useCadenceSteps(cadence.id);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const duplicar = useDuplicateCadence();

  return (
    <>
      <CadenceCard
        cadence={cadence}
        steps={steps || []}
        onArchive={onArchive}
        onRestore={onRestore}
        isArchiving={isArchiving}
        isRestoring={isRestoring}
        onHistory={() => setHistoryOpen(true)}
        onRules={() => setRulesOpen(true)}
        onDuplicate={() => duplicar.mutate({ cadenceId: cadence.id })}
        isDuplicating={duplicar.isPending}
      />
      {historyOpen && (
        <CadenceVersionHistoryDialog
          cadenceId={cadence.id}
          cadenceName={cadence.name}
          open={historyOpen}
          onOpenChange={setHistoryOpen}
        />
      )}
      {rulesOpen && (
        <CadenceStopRulesDialog
          cadence={cadence}
          open={rulesOpen}
          onOpenChange={setRulesOpen}
        />
      )}
    </>
  );
}
