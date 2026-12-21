import { FC } from 'react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ThumbsUp, ThumbsDown, Clock, Gauge } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/atoms/skeleton';
import { useNudgeFeedbackStats } from '@/hooks/assistant/useNudgeFeedbackStats';

interface Props {
  salespersonId: string | null;
  /** Janela de apuração em dias. */
  days?: number;
}

function tempoRelativo(iso: string): string {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: ptBR });
  } catch {
    return iso;
  }
}

/**
 * Taxa de aceite das sugestões proativas do assistente para o vendedor logado.
 * Fecha o ciclo do feedback gravado em `personal_assistant_nudges`: até aqui o
 * sinal era escrito e nunca lido.
 */
export const NudgeFeedbackCard: FC<Props> = ({ salespersonId, days = 30 }) => {
  const { data, isLoading, error } = useNudgeFeedbackStats(salespersonId, days);

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <Gauge className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex-1">
          Sugestões do assistente · {days} dias
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-10/12" />
        </div>
      ) : error ? (
        <p className="text-xs text-destructive">
          Não foi possível carregar a taxa de aceite das sugestões.
        </p>
      ) : !data || data.total === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhuma sugestão proativa nos últimos {days} dias. Assim que o assistente
          sugerir algo e você aceitar ou descartar, a taxa de aceite aparece aqui.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">
              {data.acceptanceRate === null ? '—' : `${data.acceptanceRate}%`}
            </span>
            <span className="text-xs text-muted-foreground">
              {data.answered === 0
                ? 'nenhuma sugestão respondida ainda'
                : `de aceite em ${data.answered} respondida(s)`}
            </span>
          </div>

          {data.acceptanceRate !== null && (
            <div
              className="h-1.5 w-full rounded-full bg-muted overflow-hidden"
              role="meter"
              aria-valuenow={data.acceptanceRate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Taxa de aceite das sugestões do assistente"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${data.acceptanceRate}%` }}
              />
            </div>
          )}

          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-muted/40 py-2">
              <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                <ThumbsUp className="h-3 w-3" />
                Aceitas
              </dt>
              <dd className="text-sm font-semibold text-foreground">{data.accepted}</dd>
            </div>
            <div className="rounded-md bg-muted/40 py-2">
              <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                <ThumbsDown className="h-3 w-3" />
                Descartadas
              </dt>
              <dd className="text-sm font-semibold text-foreground">{data.dismissed}</dd>
            </div>
            <div className="rounded-md bg-muted/40 py-2">
              <dt className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3" />
                Sem resposta
              </dt>
              <dd className="text-sm font-semibold text-foreground">{data.pending}</dd>
            </div>
          </dl>

          {data.lastNudgeAt && (
            <p className="text-[11px] text-muted-foreground">
              Última sugestão {tempoRelativo(data.lastNudgeAt)} · {data.total} no período.
            </p>
          )}
        </div>
      )}
    </Card>
  );
};
