import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { PageTransition, itemVariants } from '@/components/transitions/PageTransition';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Rocket,
  Target,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { propsClicavel } from '@/lib/a11y/clicavel';
import { useAccounts } from '@/hooks/abm/useAccounts';
import {
  useOnboardingJourneys,
  useStartOnboarding,
  useToggleOnboardingStep,
  type OnboardingJourneyStatus,
} from '@/hooks/customer-success/useOnboardingJourneys';

const STATUS_LABELS: Record<OnboardingJourneyStatus, string> = {
  not_started: 'Não iniciado',
  in_progress: 'Em Progresso',
  completed: 'Concluído',
  stalled: 'Parado',
};

const OnboardingTracking = () => {
  const { data: journeys, isLoading, error } = useOnboardingJourneys();
  const { data: accounts } = useAccounts();
  const startOnboarding = useStartOnboarding();
  const toggleStep = useToggleOnboardingStep();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');

  const tracks = useMemo(() => journeys ?? [], [journeys]);

  const accountsWithoutJourney = useMemo(() => {
    const emJornada = new Set(tracks.map(t => t.account_id));
    return (accounts ?? []).filter(a => !emJornada.has(a.id));
  }, [accounts, tracks]);

  const summary = useMemo(
    () => ({
      total: tracks.length,
      inProgress: tracks.filter(t => t.status === 'in_progress').length,
      completed: tracks.filter(t => t.status === 'completed').length,
      avgProgress: tracks.length
        ? Math.round(tracks.reduce((s, t) => s + t.progress, 0) / tracks.length)
        : 0,
    }),
    [tracks]
  );

  const handleStart = () => {
    if (!selectedAccountId) {
      toast.error('Escolha a conta do onboarding');
      return;
    }
    startOnboarding.mutate(selectedAccountId, {
      onSuccess: () => setSelectedAccountId(''),
    });
  };

  return (
    <>
      <Helmet>
        <title>Onboarding Tracking | Promo Champions</title>
        <meta
          name="description"
          content="Acompanhe a implementação e onboarding de novos clientes."
        />
      </Helmet>
      <PageTransition>
        <div className="container max-w-5xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
          <motion.div variants={itemVariants}>
            <h1 className="text-page-title font-display">Onboarding Tracking</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Acompanhe milestones de implementação de clientes
            </p>
          </motion.div>

          {/* Summary */}
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <Card className="p-4 glass border-border/40 text-center">
              <Users className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-2xl font-display font-bold">{summary.total}</p>
              <p className="text-[10px] text-muted-foreground">Total</p>
            </Card>
            <Card className="p-4 glass border-border/40 text-center">
              <Rocket className="h-5 w-5 mx-auto mb-1 text-status-warning" />
              <p className="text-2xl font-display font-bold">{summary.inProgress}</p>
              <p className="text-[10px] text-muted-foreground">Em Progresso</p>
            </Card>
            <Card className="p-4 glass border-border/40 text-center">
              <Check className="h-5 w-5 mx-auto mb-1 text-status-success" />
              <p className="text-2xl font-display font-bold">{summary.completed}</p>
              <p className="text-[10px] text-muted-foreground">Concluídos</p>
            </Card>
            <Card className="p-4 glass border-border/40 text-center">
              <Target className="h-5 w-5 mx-auto mb-1 text-info" />
              <p className="text-2xl font-display font-bold">{summary.avgProgress}%</p>
              <p className="text-[10px] text-muted-foreground">Progresso Médio</p>
            </Card>
          </motion.div>

          {/* Add new */}
          <motion.div variants={itemVariants} className="flex flex-wrap gap-2">
            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
              <SelectTrigger className="max-w-sm" aria-label="Conta para onboarding">
                <SelectValue placeholder="Escolha a conta para onboarding..." />
              </SelectTrigger>
              <SelectContent>
                {accountsWithoutJourney.length === 0 ? (
                  <SelectItem value="sem-conta" disabled>
                    Nenhuma conta sem onboarding
                  </SelectItem>
                ) : (
                  accountsWithoutJourney.map(a => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Button
              onClick={handleStart}
              size="sm"
              className="gap-1"
              disabled={startOnboarding.isPending}
            >
              <Plus className="h-4 w-4" />
              {startOnboarding.isPending ? 'Iniciando...' : 'Iniciar Onboarding'}
            </Button>
          </motion.div>

          {/* Tracks */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : error ? (
            <Card className="p-6 text-center space-y-2 border-destructive/30">
              <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
              <p className="text-sm text-muted-foreground">
                Erro ao carregar os onboardings:{' '}
                {error instanceof Error ? error.message : 'falha desconhecida'}
              </p>
            </Card>
          ) : tracks.length === 0 ? (
            <Card className="p-6 text-center space-y-2 glass border-border/40">
              <Rocket className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Nenhum onboarding em andamento — escolha uma conta acima para iniciar.
              </p>
            </Card>
          ) : (
            <motion.div variants={itemVariants} className="space-y-3">
              {tracks.map(track => (
                <Card key={track.id} className="glass border-border/40 overflow-hidden">
                  <div
                    className="p-4 flex items-center gap-4 cursor-pointer"
                    {...propsClicavel(() =>
                      setExpandedId(expandedId === track.id ? null : track.id)
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{track.account_name}</p>
                        <Badge
                          variant={track.status === 'completed' ? 'default' : 'outline'}
                          className="text-[10px]"
                        >
                          {STATUS_LABELS[track.status] ?? track.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <Progress value={track.progress} className="h-1.5 flex-1" />
                        <span className="text-xs font-semibold text-muted-foreground">
                          {track.progress}%
                        </span>
                      </div>
                    </div>
                    {expandedId === track.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>

                  {expandedId === track.id && (
                    <div className="px-4 pb-4 border-t border-border/30 pt-3 space-y-2 animate-in fade-in-0 slide-in-from-top-1">
                      {track.steps.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-1">
                          Essa jornada não tem etapas cadastradas.
                        </p>
                      ) : (
                        track.steps.map(step => (
                          <div key={step.id} className="flex items-center gap-3 py-1">
                            <Checkbox
                              checked={step.completed}
                              disabled={toggleStep.isPending}
                              aria-label={step.title}
                              onCheckedChange={() =>
                                toggleStep.mutate({
                                  journeyId: track.id,
                                  stepId: step.id,
                                  completed: !step.completed,
                                })
                              }
                            />
                            <span
                              className={cn(
                                'text-sm',
                                step.completed && 'line-through text-muted-foreground'
                              )}
                            >
                              {step.title}
                            </span>
                            {step.completed && step.completed_at && (
                              <span className="text-[10px] text-muted-foreground ml-auto">
                                {new Date(step.completed_at).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </motion.div>
          )}
        </div>
      </PageTransition>
    </>
  );
};

export default OnboardingTracking;
