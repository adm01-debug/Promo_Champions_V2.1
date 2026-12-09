import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AlertCircle, BarChart3, MessageSquare } from 'lucide-react';
import { useConversationScoreboard } from '@/hooks/conversation-intelligence/useConversationScoreboard';

function sentimentBadge(pct: number) {
  if (pct >= 60) return 'bg-success/15 text-success border-success/30' as const;
  if (pct >= 35) return 'bg-warning/15 text-warning border-warning/30' as const;
  return 'bg-destructive/15 text-destructive border-destructive/30' as const;
}

export function ConversationScoreboardPanel({ className }: { className?: string } = {}) {
  const { data, isLoading, error } = useConversationScoreboard();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-64" />
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-10 w-full" />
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
            Erro ao carregar o placar de conversas:{' '}
            {error instanceof Error ? error.message : 'falha desconhecida'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const rows = data?.rows ?? [];

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Placar de conversas por analista
        </CardTitle>
        <CardDescription>
          {rows.length === 0
            ? 'Nenhuma conversa analisada ainda.'
            : `${data?.totals.analyses ?? 0} análises · ${data?.totals.positive_pct ?? 0}% com sentimento positivo · ${data?.totals.avg_buying_signals ?? 0} sinais de compra e ${data?.totals.avg_objections ?? 0} objeções por conversa`}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Analise uma ligação para o placar da equipe começar a aparecer aqui.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Analista</TableHead>
                <TableHead className="text-right">Análises</TableHead>
                <TableHead className="text-right">Positivas</TableHead>
                <TableHead className="text-right">Negativas</TableHead>
                <TableHead className="text-right">Sinais de compra</TableHead>
                <TableHead className="text-right">Sinais de risco</TableHead>
                <TableHead className="text-right">Objeções</TableHead>
                <TableHead>Última análise</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(r => (
                <TableRow key={r.user_id}>
                  <TableCell className="font-medium">{r.user_name}</TableCell>
                  <TableCell className="text-right">{r.total_analyses}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={sentimentBadge(r.positive_pct)}>
                      {r.positive_pct}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{r.negative_count}</TableCell>
                  <TableCell className="text-right">
                    {r.avg_buying_signals.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.avg_risk_signals.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.avg_objections.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {r.last_analysis_at
                      ? new Date(r.last_analysis_at).toLocaleDateString('pt-BR')
                      : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
