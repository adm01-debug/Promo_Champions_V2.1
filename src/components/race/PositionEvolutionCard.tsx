import { useMemo } from 'react';
import { Camera, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCapturarSnapshotDaArena,
  useSnapshotsDaArena,
} from '@/hooks/race/useSnapshotsDaArena';
import { evolucaoDePosicao, type EntradaDoPlacar } from '@/hooks/race/snapshotHelpers';

interface Props {
  seasonId: string | undefined;
  salespersonId: string | undefined;
  /** Placar atual, usado só pelo botão de captura do admin. */
  placar: EntradaDoPlacar[];
  isAdmin: boolean;
}

/** Evolução da posição do piloto dia a dia (race_daily_snapshots). */
export function PositionEvolutionCard({
  seasonId,
  salespersonId,
  placar,
  isAdmin,
}: Props) {
  const { data, isLoading, isError, error } = useSnapshotsDaArena(seasonId);
  const capturar = useCapturarSnapshotDaArena(seasonId);
  const evolucao = useMemo(
    () => (salespersonId ? evolucaoDePosicao(data ?? [], salespersonId) : null),
    [data, salespersonId]
  );

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          Evolução da posição
        </CardTitle>
        {isAdmin && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-xs"
            disabled={capturar.isPending || placar.length === 0}
            onClick={() => capturar.mutate(placar)}
          >
            <Camera className="h-3 w-3" />
            {capturar.isPending ? 'Capturando…' : 'Capturar snapshot de hoje'}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-40" />
        ) : isError ? (
          <p className="text-xs text-destructive">
            Não foi possível carregar o histórico:{' '}
            {error instanceof Error ? error.message : 'erro desconhecido'}
          </p>
        ) : !evolucao || evolucao.pontos.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            O histórico começa no primeiro check-in diário da temporada.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Melhor posição:{' '}
              <strong className="text-foreground">#{evolucao.melhor}</strong>
              {evolucao.variacao !== null && evolucao.variacao !== 0 && (
                <span
                  className={
                    evolucao.variacao > 0 ? 'ml-2 text-success' : 'ml-2 text-destructive'
                  }
                >
                  {evolucao.variacao > 0 ? `+${evolucao.variacao}` : evolucao.variacao}{' '}
                  posições desde o início
                </span>
              )}
            </p>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={evolucao.pontos}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="data"
                  tickFormatter={v =>
                    format(new Date(`${v}T12:00:00`), 'dd/MM', { locale: ptBR })
                  }
                  tick={{ fontSize: 10 }}
                />
                {/* Posição 1 no topo: eixo invertido. */}
                <YAxis
                  reversed
                  allowDecimals={false}
                  domain={[1, 'dataMax']}
                  tick={{ fontSize: 10 }}
                  width={28}
                />
                <Tooltip
                  labelFormatter={v =>
                    format(new Date(`${v}T12:00:00`), 'dd/MM/yyyy', { locale: ptBR })
                  }
                  formatter={value => [`#${value}`, 'Posição']}
                />
                <Line
                  type="monotone"
                  dataKey="rank"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
