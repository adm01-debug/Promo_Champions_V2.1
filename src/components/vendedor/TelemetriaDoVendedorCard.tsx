import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSalespersonTelemetry } from '@/hooks/useSalespersonTelemetry';
import { agruparSeries, rotuloDaMetrica } from './telemetriaHelpers';
import { Button } from '@/components/ui/button';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useCapturarTelemetria } from '@/hooks/produtores/useAtualizarProdutores';

export function TelemetriaDoVendedorCard({ salespersonId }: { salespersonId: string }) {
  const { data, isLoading, isError, error } = useSalespersonTelemetry(salespersonId);
  const series = useMemo(() => agruparSeries(data ?? []), [data]);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const { isAdminOrManager } = useUserRoles();
  const capturar = useCapturarTelemetria();
  const atual = series.find(s => s.tipo === escolhida) ?? series[0];

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-section-title flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          Telemetria de desempenho
        </CardTitle>
        {isAdminOrManager && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={() => capturar.mutate()}
            disabled={capturar.isPending}
          >
            Capturar agora
          </Button>
        )}
        {series.length > 1 && (
          <Select value={atual?.tipo} onValueChange={setEscolhida}>
            <SelectTrigger className="w-52 h-8 text-xs" aria-label="Métrica">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {series.map(s => (
                <SelectItem key={s.tipo} value={s.tipo}>
                  {rotuloDaMetrica(s.tipo)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-48" />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar a telemetria:{' '}
            {error instanceof Error ? error.message : 'erro desconhecido'}
          </p>
        ) : !atual ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Sem telemetria registrada nos últimos 60 dias.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm">
              {rotuloDaMetrica(atual.tipo)}:{' '}
              <strong className="tabular-nums">{atual.ultimo}</strong>
              {atual.variacao !== null && (
                <span
                  className={`ml-2 text-xs ${atual.variacao >= 0 ? 'text-success' : 'text-destructive'}`}
                >
                  {atual.variacao >= 0 ? '+' : ''}
                  {atual.variacao} vs. leitura anterior
                </span>
              )}
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={atual.pontos}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="data"
                  tickFormatter={v => format(new Date(v), 'dd/MM', { locale: ptBR })}
                  tick={{ fontSize: 11 }}
                />
                <YAxis tick={{ fontSize: 11 }} width={40} />
                <Tooltip
                  labelFormatter={v =>
                    format(new Date(String(v)), 'dd/MM/yyyy HH:mm', { locale: ptBR })
                  }
                />
                <Line
                  type="monotone"
                  dataKey="valor"
                  name={rotuloDaMetrica(atual.tipo)}
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
