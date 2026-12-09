import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  agruparAdocaoPorConta,
  useEventosDeUso,
} from '@/hooks/customer-success/useProductUsage';

const TODAS = '__todas__';

/** Adoção por conta: funcionalidade (feature_key) × eventos, vinda de product_usage_events (últimos 30 dias). */
export function ProductUsageEventsPanel({
  nomeDaConta,
}: {
  nomeDaConta: (accountId: string) => string;
}) {
  const { data, isLoading, isError, refetch } = useEventosDeUso(30);
  const [contaId, setContaId] = useState<string>(TODAS);

  const contas = useMemo(() => agruparAdocaoPorConta(data ?? []), [data]);
  const visiveis =
    contaId === TODAS ? contas.slice(0, 15) : contas.filter(c => c.accountId === contaId);

  return (
    <Card className="glass border-border/50 mt-4">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-section-title text-sm flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          Uso por funcionalidade (30 dias)
        </CardTitle>
        {contas.length > 0 && (
          <Select value={contaId} onValueChange={setContaId}>
            <SelectTrigger className="w-56 h-8 text-xs" aria-label="Conta">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODAS}>Todas as contas (top 15)</SelectItem>
              {contas.map(c => (
                <SelectItem key={c.accountId} value={c.accountId}>
                  {nomeDaConta(c.accountId)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : isError ? (
          <div role="alert" className="text-center py-6 space-y-2">
            <p className="text-sm text-destructive">
              Não foi possível carregar os eventos de uso.
            </p>
            <button type="button" className="text-xs underline" onClick={() => refetch()}>
              Tentar novamente
            </button>
          </div>
        ) : contas.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum evento de uso registrado nos últimos 30 dias.
          </p>
        ) : (
          visiveis.map(c => (
            <div key={c.accountId} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{nomeDaConta(c.accountId)}</span>
                <Badge variant="secondary">{c.totalEventos} eventos</Badge>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Funcionalidade</TableHead>
                    <TableHead className="text-right">Eventos</TableHead>
                    <TableHead className="text-right">Usuários</TableHead>
                    <TableHead>Último uso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {c.features.map(f => (
                    <TableRow key={f.featureKey}>
                      <TableCell className="font-mono text-xs">{f.featureKey}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {f.eventos}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {f.usuarios}
                      </TableCell>
                      <TableCell>
                        {new Date(f.ultimoEm).toLocaleDateString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
