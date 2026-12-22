/**
 * Painel "Sem assinante": eventos de win/loss que saíram e não tinham para quem ir.
 *
 * Lê `winloss_webhook_dispatch_metrics` (métrica `broadcast_no_subscribers`), que o
 * `winloss-webhook-dispatcher` grava justamente para o admin não precisar caçar em log.
 * É falha silenciosa: sem esta tela, o evento não aparece em dead letters — ele nem
 * chegou a ser entregue a ninguém — e some.
 */
import { useState } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useBroadcastSemAssinante,
  type MotivoSemAssinante,
} from '@/hooks/win-loss/useBroadcastSemAssinante';

const MOTIVO_ROTULO: Record<MotivoSemAssinante, string> = {
  no_active_subscriptions: 'Nenhuma assinatura ativa',
  no_event_match: 'Assinatura ativa não escuta este evento',
  desconhecido: 'Motivo não registrado',
};

const MOTIVO_DICA: Record<MotivoSemAssinante, string> = {
  no_active_subscriptions: 'Cadastre ou reative uma assinatura de webhook.',
  no_event_match: 'Inclua este evento na lista de eventos da assinatura.',
  desconhecido: 'Verifique o log do dispatcher por request_id.',
};

const JANELAS = [
  { valor: '7', rotulo: 'Últimos 7 dias' },
  { valor: '30', rotulo: 'Últimos 30 dias' },
  { valor: '90', rotulo: 'Últimos 90 dias' },
  { valor: '0', rotulo: 'Tudo que está guardado' },
];

export function BroadcastSemAssinantePanel() {
  const [janela, setJanela] = useState('30');
  const consulta = useBroadcastSemAssinante(Number(janela));
  const dados = consulta.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Evento que saiu sem nenhuma assinatura para receber. Não vira dead letter: não
          houve tentativa de entrega.
        </p>
        <Select value={janela} onValueChange={setJanela}>
          <SelectTrigger className="w-56" aria-label="Janela de tempo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {JANELAS.map(j => (
              <SelectItem key={j.valor} value={j.valor}>
                {j.rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {consulta.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : consulta.isError ? (
        <div role="alert" className="space-y-2 py-8 text-center">
          <p className="text-sm text-destructive">
            Não foi possível carregar as ocorrências. Esta leitura é restrita a admin.
          </p>
          <Button variant="outline" size="sm" onClick={() => consulta.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !dados || dados.total === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Inbox className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Nenhum evento ficou sem assinante nesta janela.
          </p>
        </div>
      ) : (
        <>
          <Card className="border-destructive/40">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                {dados.total} evento(s) sem assinante
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {dados.porEvento.map(e => (
                <div
                  key={e.event}
                  className="flex flex-wrap items-center justify-between gap-2 border-b py-2 last:border-b-0"
                >
                  <div>
                    <p className="font-medium">{e.event}</p>
                    <p className="text-xs text-muted-foreground">
                      {MOTIVO_ROTULO[e.motivo]} · {MOTIVO_DICA[e.motivo]}
                    </p>
                  </div>
                  <Badge variant="destructive">{e.total}x</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quando</TableHead>
                <TableHead>Evento</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right">Assinaturas ativas</TableHead>
                <TableHead>request_id</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dados.ocorrencias.map(o => (
                <TableRow key={o.id}>
                  <TableCell className="whitespace-nowrap">
                    {new Date(o.em).toLocaleString('pt-BR')}
                  </TableCell>
                  <TableCell>{o.event}</TableCell>
                  <TableCell>{MOTIVO_ROTULO[o.motivo]}</TableCell>
                  <TableCell className="text-right">{o.assinaturasAtivas}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {o.requestId ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}
