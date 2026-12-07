import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { AlertTriangle, CheckCircle2, Download, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatBRL } from './cs360Helpers';
import { sanitizeCsvCell } from '@/utils/csvExport';
import type { WhitespaceAnalysis } from '@/hooks/customer-success/useFilteredCS360Data';

interface CS360WhitespaceProps {
  analysis: WhitespaceAnalysis;
}

/**
 * F0083 — matriz conta x categoria com as lacunas de cross-sell destacadas.
 * Uma marca verde = a conta ja comprou a categoria; vazio = nunca comprou
 * (a lacuna). Ordenado pela receita que a conta deixa na mesa.
 */
export function CS360Whitespace({ analysis }: CS360WhitespaceProps) {
  const [busca, setBusca] = useState('');

  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return termo
      ? analysis.matrix.filter(m => m.accountName.toLowerCase().includes(termo))
      : analysis.matrix;
  }, [analysis.matrix, busca]);

  const gapsPorConta = useMemo(
    () => new Map(analysis.rows.map(r => [r.accountId, r])),
    [analysis.rows]
  );

  const totalLacunas = analysis.rows.reduce((s, r) => s + r.gaps.length, 0);
  const contasComCompra = analysis.rows.filter(r => r.bought.length > 0).length;
  const receitaNaMesa = analysis.rows.reduce((s, r) => s + r.missingRevenue, 0);

  const exportar = () => {
    const cabecalho = [
      'Conta',
      ...analysis.categories,
      'Lacunas',
      'Receita no periodo',
      'Receita na mesa',
    ];
    const corpo = analysis.matrix.map(m => {
      const row = gapsPorConta.get(m.accountId);
      return [
        sanitizeCsvCell(m.accountName),
        ...analysis.categories.map(c => (m.bought[c] ? 'comprou' : 'nunca comprou')),
        String(row?.gaps.length ?? 0),
        String(row?.revenue ?? 0),
        String(row?.missingRevenue ?? 0),
      ];
    });
    const csv = Papa.unparse([cabecalho, ...corpo], { delimiter: ';' });
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute(
      'download',
      `cs360-whitespace-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  if (analysis.categories.length === 0) {
    return (
      <Card className="glass border-border/50">
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhuma categoria de produto cadastrada ainda. A matriz aparece assim que o
          catálogo tiver produtos com categoria e houver pedidos no período.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="glass border-border/50">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase text-muted-foreground">
              Contas com compra no período
            </div>
            <div className="font-bold text-xl">
              {contasComCompra}
              <span className="text-sm text-muted-foreground">
                {' '}
                / {analysis.totalAccounts}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="glass border-border/50">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase text-muted-foreground">
              Lacunas de cross-sell
            </div>
            <div className="font-bold text-xl">{totalLacunas}</div>
            <div className="text-[10px] text-muted-foreground">
              pares conta × categoria nunca comprados
            </div>
          </CardContent>
        </Card>
        <Card className="glass border-border/50">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase text-muted-foreground">
              Receita na mesa (estimada)
            </div>
            <div className="font-bold text-xl text-warning">
              {formatBRL(receitaNaMesa)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              ticket médio × categorias nunca compradas
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass border-border/50">
        <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-section-title text-sm">
            Matriz conta × categoria
          </CardTitle>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={busca}
                onChange={e => setBusca(e.target.value)}
                placeholder="Buscar conta..."
                className="h-8 pl-7 w-48 text-xs"
                aria-label="Buscar conta na matriz de whitespace"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={exportar}
              disabled={analysis.matrix.length === 0}
            >
              <Download className="h-3.5 w-3.5 mr-1" /> CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma conta encontrada para “{busca}”.
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase text-muted-foreground border-b border-border/40">
                  <th className="py-2 pr-3 font-medium sticky left-0 bg-background">
                    Conta
                  </th>
                  {analysis.categories.map(c => (
                    <th
                      key={c}
                      className="py-2 px-1 font-medium text-center whitespace-nowrap"
                    >
                      {c}
                    </th>
                  ))}
                  <th className="py-2 px-2 font-medium text-center whitespace-nowrap">
                    Lacunas
                  </th>
                  <th className="py-2 pl-2 font-medium text-right whitespace-nowrap">
                    Na mesa
                  </th>
                </tr>
              </thead>
              <tbody>
                {linhas.map(m => {
                  const row = gapsPorConta.get(m.accountId);
                  return (
                    <tr
                      key={m.accountId}
                      className="border-b border-border/20 hover:bg-muted/30"
                    >
                      <td className="py-1.5 pr-3 font-medium whitespace-nowrap sticky left-0 bg-background">
                        {m.accountName}
                      </td>
                      {analysis.categories.map(c => (
                        <td key={c} className="py-1.5 px-1 text-center">
                          {m.bought[c] ? (
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-success inline"
                              aria-label={`${m.accountName} já comprou ${c}`}
                            />
                          ) : (
                            <span
                              className="block h-1.5 w-1.5 rounded-full bg-warning/60 mx-auto"
                              title={`${m.accountName} nunca comprou ${c}`}
                              aria-label={`lacuna: nunca comprou ${c}`}
                            />
                          )}
                        </td>
                      ))}
                      <td className="py-1.5 px-2 text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] font-mono',
                            (row?.gaps.length ?? 0) === 0
                              ? 'border-success/30 text-success'
                              : 'border-warning/40 text-warning'
                          )}
                        >
                          {row?.gaps.length ?? 0}
                        </Badge>
                      </td>
                      <td className="py-1.5 pl-2 text-right text-muted-foreground">
                        {formatBRL(row?.missingRevenue ?? 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <p className="text-[10px] text-muted-foreground mt-3 flex items-start gap-1">
            <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
            Ponto amarelo = a conta nunca comprou a categoria no período filtrado. A
            receita na mesa é uma estimativa (ticket médio da conta × lacunas), não um
            pedido em aberto.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
