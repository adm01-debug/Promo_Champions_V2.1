import { FC } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBRL } from '@/lib/money';
import { cn } from '@/lib/utils';
import {
  mensagemDeErro,
  useHistoricalBenchmark,
  type ComparativoDePeriodo,
} from '@/hooks/analytics/useHistoricalBenchmark';

interface ComparativoPeriodoCardProps {
  inicio: Date | undefined;
  fim: Date | undefined;
  salespersonId?: string | null;
}

function formatarVariacao(pct: number): string {
  const sinal = pct > 0 ? '+' : '';
  return `${sinal}${pct.toFixed(1)}%`;
}

const Variacao: FC<{ pct: number | null }> = ({ pct }) => {
  if (pct === null) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        Sem base no perÃ­odo anterior
      </span>
    );
  }
  const subiu = pct > 0;
  const caiu = pct < 0;
  const Icone = subiu ? ArrowUpRight : caiu ? ArrowDownRight : ArrowRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-sm font-medium',
        subiu && 'text-emerald-600',
        caiu && 'text-destructive',
        !subiu && !caiu && 'text-muted-foreground'
      )}
    >
      <Icone className="h-4 w-4" aria-hidden="true" />
      {formatarVariacao(pct)}
    </span>
  );
};

const Linha: FC<{
  rotulo: string;
  atual: string;
  anterior: string;
  pct: number | null;
}> = ({ rotulo, atual, anterior, pct }) => (
  <div className="flex items-baseline justify-between gap-4 border-b py-3 last:border-b-0">
    <div>
      <p className="text-sm text-muted-foreground">{rotulo}</p>
      <p className="text-xl font-semibold">{atual}</p>
    </div>
    <div className="text-right">
      <p className="text-xs text-muted-foreground">Período anterior: {anterior}</p>
      <Variacao pct={pct} />
    </div>
  </div>
);

const Corpo: FC<{ dados: ComparativoDePeriodo }> = ({ dados }) => (
  <>
    <Linha
      rotulo="Receita fechada"
      atual={formatBRL(dados.receitaAtual)}
      anterior={formatBRL(dados.receitaAnterior)}
      pct={dados.variacaoReceitaPct}
    />
    <Linha
      rotulo="Negócios fechados"
      atual={String(dados.negociosAtual)}
      anterior={String(dados.negociosAnterior)}
      pct={dados.variacaoNegociosPct}
    />
  </>
);

export const ComparativoPeriodoCard: FC<ComparativoPeriodoCardProps> = ({
  inicio,
  fim,
  salespersonId = null,
}) => {
  const { data, isLoading, error } = useHistoricalBenchmark(inicio, fim, salespersonId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Comparativo com o período anterior</CardTitle>
        <CardDescription>
          Mesma quantidade de dias imediatamente antes do período selecionado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}
        {!isLoading && error && (
          <p className="text-sm text-destructive">{mensagemDeErro(error)}</p>
        )}
        {!isLoading && !error && !data && (
          <p className="text-sm text-muted-foreground">
            Nenhum negócio fechado no período selecionado.
          </p>
        )}
        {!isLoading && !error && data && <Corpo dados={data} />}
      </CardContent>
    </Card>
  );
};
