import { Gauge, RefreshCw } from 'lucide-react';
import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { Button } from '@/components/ui/button';
import {
  useClientLeadScore,
  useRecalculateLeadScore,
} from '@/hooks/crm/useRecalculateLeadScore';
import { ReindexEntityButton } from '@/components/semantic/ReindexEntityButton';

/** Score do lead do cliente + ações "Recalcular score" (update_lead_score) e "Reindexar busca". */
export function ClientLeadScoreCard({ clientName }: { clientName: string }) {
  const { data: cliente, isLoading, error } = useClientLeadScore(clientName);
  const recalcular = useRecalculateLeadScore(clientName);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/40 p-4">
      <div className="flex items-center gap-3">
        <Gauge className="h-5 w-5 text-primary" />
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Score do lead
          </p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : error ? (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível carregar o score: {mensagemDeErro(error)}
            </p>
          ) : !cliente ? (
            <p className="text-sm text-muted-foreground">
              Cliente sem cadastro vinculado ao nome — não há score para calcular.
            </p>
          ) : (
            <p className="text-2xl font-bold" data-testid="lead-score-valor">
              {cliente.lead_score ?? '—'}
            </p>
          )}
        </div>
      </div>
      {cliente && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={recalcular.isPending}
            onClick={() => recalcular.mutate(cliente.id)}
          >
            <RefreshCw
              className={`mr-1 h-4 w-4 ${recalcular.isPending ? 'animate-spin' : ''}`}
            />
            {recalcular.isPending ? 'Recalculando...' : 'Recalcular score'}
          </Button>
          <ReindexEntityButton tipo="client" entityId={cliente.id} />
        </div>
      )}
    </div>
  );
}
