import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  Activity,
  Clock,
  Bell,
  Play,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Shield,
} from 'lucide-react';

interface AutomationJob {
  id: string;
  name: string;
  description: string;
  edgeFunctionName: string;
  icon: React.ReactNode;
  category: 'monitoring' | 'alerts' | 'maintenance';
}

const REASSIGN_FUNCTION = 'auto-reassign-inactive';

interface ReassignData {
  enabled?: boolean;
  dry_run?: boolean;
  eligible?: number;
  reassigned?: number;
}

const REASSIGN_OFF =
  'A reatribuição automática está desligada nas configurações de carteira.';

function resultMessage(functionName: string, data: unknown): string {
  if (functionName !== REASSIGN_FUNCTION) return JSON.stringify(data).slice(0, 200);
  const { enabled, reassigned = 0 } = (data ?? {}) as ReassignData;
  if (enabled === false) return `${REASSIGN_OFF} Nada mudou.`;
  return `${reassigned} cliente(s) reatribuído(s).`;
}

const AUTOMATION_JOBS: AutomationJob[] = [
  {
    id: 'activity-goals',
    name: 'Alertas de Metas de Atividade',
    description:
      'Verifica o progresso das metas de atividades e envia alertas para vendedores abaixo do esperado.',
    edgeFunctionName: 'activity-goal-alerts',
    icon: <Activity className="h-4 w-4" />,
    category: 'alerts',
  },
  {
    id: 'lead-sla',
    name: 'Verificação de SLA de Leads',
    description:
      'Detecta leads que ultrapassaram o tempo máximo sem contato e notifica os responsáveis.',
    edgeFunctionName: 'check-lead-sla',
    icon: <Clock className="h-4 w-4" />,
    category: 'monitoring',
  },
  {
    id: 'challenge-expiration',
    name: 'Alertas de Expiração de Desafios',
    description: 'Notifica vendedores sobre desafios prestes a expirar.',
    edgeFunctionName: 'challenge-expiration-alerts',
    icon: <Bell className="h-4 w-4" />,
    category: 'alerts',
  },
  {
    id: 'auto-reassign',
    name: 'Reatribuição Automática',
    description: 'Reatribui clientes inativos da carteira para outros vendedores.',
    edgeFunctionName: REASSIGN_FUNCTION,
    icon: <Shield className="h-4 w-4" />,
    category: 'maintenance',
  },
];

export function BackendAutomationMonitor() {
  const [results, setResults] = useState<
    Record<string, { status: 'success' | 'error'; message: string }>
  >({});
  const [confirmReassign, setConfirmReassign] = useState(false);

  // Conta, sem gravar nada, quantos clientes a reatribuição mudaria agora.
  const preview = useQuery({
    queryKey: ['auto-reassign-preview'],
    enabled: confirmReassign,
    // Recontar a cada abertura: a carteira muda e o App guarda dados por 60s.
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke(REASSIGN_FUNCTION, {
        body: { dryRun: true },
      });
      if (error) throw error;
      return data as ReassignData;
    },
  });
  const eligible = preview.data?.dry_run ? (preview.data.eligible ?? 0) : 0;

  const runJob = useMutation({
    mutationFn: async (functionName: string) => {
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: {},
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data, functionName) => {
      setResults(prev => ({
        ...prev,
        [functionName]: {
          status: 'success',
          message: resultMessage(functionName, data),
        },
      }));
      toast.success('Automação executada com sucesso!');
    },
    onError: (error, functionName) => {
      setResults(prev => ({
        ...prev,
        [functionName]: { status: 'error', message: error.message },
      }));
      toast.error('Erro ao executar automação');
    },
  });

  const categoryLabels: Record<string, string> = {
    monitoring: 'Monitoramento',
    alerts: 'Alertas',
    maintenance: 'Manutenção',
  };

  const categoryColors: Record<string, string> = {
    monitoring: 'bg-primary/10 text-primary',
    alerts: 'bg-destructive/10 text-destructive',
    maintenance: 'bg-muted text-muted-foreground',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Automações de Backend
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Execute e monitore as automações do sistema. Estas funções normalmente rodam em
          background via cron jobs.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {AUTOMATION_JOBS.map((job: AutomationJob) => {
          const result = results[job.edgeFunctionName];
          const isRunning = runJob.isPending && runJob.variables === job.edgeFunctionName;

          return (
            <div
              key={job.id}
              className="flex items-center gap-4 p-4 rounded-lg border bg-card hover:bg-accent/30 transition-colors"
            >
              <div className="p-2 rounded-lg bg-primary/10 text-primary">{job.icon}</div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">{job.name}</span>
                  <Badge
                    variant="outline"
                    className={`text-xs ${categoryColors[job.category]}`}
                  >
                    {categoryLabels[job.category]}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{job.description}</p>

                {result && (
                  <div className="flex items-center gap-1.5 mt-2">
                    {result.status === 'success' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                    )}
                    <span className="text-xs text-muted-foreground truncate max-w-[300px]">
                      {result.message}
                    </span>
                  </div>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={isRunning}
                onClick={() =>
                  job.edgeFunctionName === REASSIGN_FUNCTION
                    ? setConfirmReassign(true)
                    : runJob.mutate(job.edgeFunctionName)
                }
                className="gap-1.5 shrink-0"
              >
                {isRunning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Executar
              </Button>
            </div>
          );
        })}
      </CardContent>

      <AlertDialog open={confirmReassign} onOpenChange={setConfirmReassign}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reatribuir clientes inativos?</AlertDialogTitle>
            <AlertDialogDescription aria-live="polite">
              {preview.isFetching
                ? 'Contando os clientes que mudariam de vendedor...'
                : preview.isError
                  ? 'Não foi possível contar os clientes. Nada foi alterado.'
                  : preview.data?.enabled === false
                    ? `${REASSIGN_OFF} Executar não muda nada.`
                    : eligible === 0
                      ? 'Nenhum cliente está elegível agora. Nada vai mudar.'
                      : `${eligible} cliente(s) inativo(s) vão mudar de vendedor na carteira. A mudança não é desfeita automaticamente.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {preview.isError && (
              <Button variant="outline" onClick={() => void preview.refetch()}>
                Tentar de novo
              </Button>
            )}
            <AlertDialogAction
              disabled={preview.isFetching || preview.isError || eligible === 0}
              onClick={() => runJob.mutate(REASSIGN_FUNCTION)}
            >
              Reatribuir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
