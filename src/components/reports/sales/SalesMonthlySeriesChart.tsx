import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { FC } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMonthlySalesSummary } from '@/hooks/reports/useMonthlySalesSummary';
import { formatBRL } from '@/lib/money';
import { totalizarSerie } from '@/lib/reports/serieMensalDeVendas';

/**
 * Série mensal consolidada (receita, ganhos e perdidos) de monthly_sales_summary.
 * A tabela só é legível por admin/manager: use `habilitado` para os demais não consultarem.
 */
export const SalesMonthlySeriesChart: FC<{ habilitado?: boolean }> = ({
  habilitado = true,
}) => {
  const { data, isLoading, error } = useMonthlySalesSummary(12, habilitado);

  if (!habilitado) return null;

  if (isLoading)
    return <Skeleton className="h-72 rounded-xl" data-testid="serie-carregando" />;

  if (error) {
    return (
      <Card className="p-5" role="alert">
        <h3 className="text-section-title mb-1">Série mensal</h3>
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar a série mensal: {mensagemDeErro(error)}
        </p>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className="p-5">
        <h3 className="text-section-title mb-1">Série mensal</h3>
        <p className="text-sm text-muted-foreground">Sem meses consolidados ainda.</p>
      </Card>
    );
  }

  const totais = totalizarSerie(data);

  return (
    <Card className="p-5" data-report-chart="monthly-series">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-section-title">Série mensal — receita, ganhos e perdidos</h3>
        <p className="text-xs text-muted-foreground">
          Últimos {data.length} meses: {formatBRL(totais.receita)} · {totais.ganhos}{' '}
          ganhos · {totais.perdidos} perdidos
          {totais.taxaDeGanho !== null && ` · ${totais.taxaDeGanho}% de ganho`}
        </p>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(var(--border))"
              opacity={0.4}
            />
            <XAxis dataKey="rotulo" stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <YAxis
              yAxisId="receita"
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickFormatter={v => formatBRL(Number(v))}
              width={80}
            />
            <YAxis
              yAxisId="qtd"
              orientation="right"
              allowDecimals={false}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              width={30}
            />
            <Tooltip
              formatter={(valor, nome) =>
                nome === 'Receita' ? formatBRL(Number(valor)) : String(valor)
              }
            />
            <Legend />
            <Bar
              yAxisId="qtd"
              dataKey="ganhos"
              name="Ganhos"
              fill="hsl(var(--success))"
            />
            <Bar
              yAxisId="qtd"
              dataKey="perdidos"
              name="Perdidos"
              fill="hsl(var(--destructive))"
            />
            <Line
              yAxisId="receita"
              type="monotone"
              dataKey="receita"
              name="Receita"
              stroke="hsl(var(--primary))"
              strokeWidth={2.5}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
