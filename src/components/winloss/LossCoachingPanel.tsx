import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, GraduationCap, Sparkles, TrendingDown } from 'lucide-react';
import { formatBRL } from '@/lib/money';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  useGenerateLossCoaching,
  useLostAnalyses,
} from '@/hooks/win-loss/useLossCoaching';

/** Lições geradas na sessão atual, por análise. */
type LessonsByAnalysis = Record<string, string[]>;

export function LossCoachingPanel() {
  const { data, isLoading, error } = useLostAnalyses();
  const { isAdminOrManager } = useUserRoles();
  const generate = useGenerateLossCoaching();
  const [lessons, setLessons] = useState<LessonsByAnalysis>({});
  const [runningId, setRunningId] = useState<string | null>(null);

  const run = (analysisId: string, salespersonId: string | null) => {
    setRunningId(analysisId);
    generate.mutate(
      { analysisId, salespersonId },
      {
        onSuccess: result => {
          if (result.count > 0) {
            setLessons(prev => ({ ...prev, [analysisId]: result.lessons }));
          }
        },
        onSettled: () => setRunningId(null),
      }
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-56" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="p-6 text-center space-y-2">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm text-muted-foreground">
            Erro ao carregar as perdas:{' '}
            {error instanceof Error ? error.message : 'falha desconhecida'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <GraduationCap className="h-4 w-4" />
          Lições do coach a partir das perdas
        </CardTitle>
        <CardDescription>
          {isAdminOrManager
            ? 'Gere 3 lições acionáveis por deal perdido. A sessão de coaching é criada para o vendedor responsável.'
            : 'Somente admin ou gestor pode gerar as lições de coaching.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {(data ?? []).length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <TrendingDown className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhuma perda analisada ainda — registre o motivo da perda para liberar o
              coaching.
            </p>
          </div>
        ) : (
          (data ?? []).map(loss => {
            const generated = lessons[loss.id];
            const isRunning = runningId === loss.id && generate.isPending;
            return (
              <div key={loss.id} className="rounded-md border p-3 space-y-2">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{loss.client_name}</span>
                      <Badge variant="outline">{formatBRL(loss.amount)}</Badge>
                      {loss.competitor && (
                        <Badge variant="secondary">perdido para {loss.competitor}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {loss.product_name} · {loss.salesperson_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {loss.primary_reason ?? 'Sem motivo registrado'}
                      {loss.lost_stage ? ` · estágio ${loss.lost_stage}` : ''} ·{' '}
                      {new Date(loss.analyzed_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  {isAdminOrManager && (
                    <Button
                      size="sm"
                      variant={generated ? 'ghost' : 'outline'}
                      disabled={generate.isPending}
                      onClick={() => run(loss.id, loss.salesperson_id)}
                    >
                      <Sparkles
                        className={`h-4 w-4 mr-2 ${isRunning ? 'animate-pulse' : ''}`}
                      />
                      {isRunning
                        ? 'Gerando...'
                        : generated
                          ? 'Gerar de novo'
                          : 'Gerar lições do coach'}
                    </Button>
                  )}
                </div>
                {generated && (
                  <ul className="list-decimal pl-5 space-y-1 text-sm">
                    {generated.map((licao, i) => (
                      <li key={`${loss.id}-${i}`}>{licao}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
