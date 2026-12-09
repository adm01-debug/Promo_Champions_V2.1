/**
 * AdminApostasPage — apostas de performance e liquidação.
 *
 * Lista as apostas da equipe e permite ao admin liquidar as que bateram a meta
 * (XP = aposta × multiplicador) ou venceram sem bater (perde a aposta de XP).
 */
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminApostas,
  useLiquidarApostas,
} from '@/hooks/gamification/useAdminApostas';
import {
  resumoDasApostas,
  situacaoDaAposta,
  xpDaLiquidacao,
  type SituacaoDaAposta,
} from '@/hooks/gamification/apostasHelpers';

const ROTULO: Record<SituacaoDaAposta, string> = {
  em_andamento: 'Em andamento',
  ganha_pendente: 'Meta batida — liquidar',
  vencida_pendente: 'Vencida — liquidar',
  resolvida: 'Resolvida',
};

const STATUS: Record<string, string> = {
  active: 'Ativa',
  won: 'Ganha',
  lost: 'Perdida',
  cancelled: 'Cancelada',
};

export default function AdminApostasPage() {
  const { data, isLoading, isError, error } = useAdminApostas();
  const liquidar = useLiquidarApostas();
  const [confirmando, setConfirmando] = useState(false);

  const resumo = resumoDasApostas(data ?? []);

  return (
    <div className="container mx-auto space-y-6 p-6">
      <Helmet>
        <title>Apostas de Performance | Promo Champions</title>
      </Helmet>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Apostas de Performance</h1>
          <p className="text-sm text-muted-foreground">
            Apostas de XP dos vendedores. Liquidar credita o XP das ganhas e debita o das
            vencidas sem meta.
          </p>
        </div>
        <Button
          onClick={() => setConfirmando(true)}
          disabled={liquidar.isPending || isLoading || resumo.pendentes === 0}
        >
          {liquidar.isPending
            ? 'Liquidando…'
            : `Liquidar pendentes (${resumo.pendentes})`}
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Em andamento', resumo.emAndamento],
          ['Meta batida', resumo.ganhasPendentes],
          ['Vencidas', resumo.vencidasPendentes],
          ['Resolvidas', resumo.resolvidas],
        ].map(([rotulo, valor]) => (
          <Card key={rotulo}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{rotulo}</p>
              <p className="text-2xl font-bold tabular-nums">{isLoading ? '—' : valor}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Apostas</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48" />
          ) : isError ? (
            <p className="text-sm text-destructive">
              Não foi possível carregar as apostas:{' '}
              {error instanceof Error ? error.message : 'erro desconhecido'}
            </p>
          ) : !data?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhuma aposta registrada ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendedor</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Progresso</TableHead>
                  <TableHead className="text-right">XP apostado</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead className="text-right">XP na liquidação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(a => {
                  const sit = situacaoDaAposta(a);
                  const xp = xpDaLiquidacao(a);
                  return (
                    <TableRow key={a.id}>
                      <TableCell>{a.salespeople?.name ?? '—'}</TableCell>
                      <TableCell>{a.bet_type}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {a.current_value}/{a.target_value}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {a.xp_wagered} ×{a.xp_multiplier}
                      </TableCell>
                      <TableCell>
                        {format(new Date(a.ends_at), 'dd/MM/yyyy HH:mm', {
                          locale: ptBR,
                        })}
                      </TableCell>
                      <TableCell>
                        <Badge variant={sit === 'resolvida' ? 'secondary' : 'outline'}>
                          {sit === 'resolvida'
                            ? (STATUS[a.status] ?? a.status)
                            : ROTULO[sit]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {xp === 0 ? '—' : `${xp > 0 ? '+' : ''}${xp}`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Liquidar apostas pendentes?</AlertDialogTitle>
            <AlertDialogDescription>
              {resumo.ganhasPendentes} ganhas terão XP creditado e{' '}
              {resumo.vencidasPendentes} vencidas terão o XP apostado debitado. A
              liquidação não pode ser desfeita por esta tela.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmando(false);
                liquidar.mutate();
              }}
            >
              Liquidar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
