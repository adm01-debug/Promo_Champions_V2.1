import { ArrowDownRight, ArrowUpRight, Minus, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useMeuHistoricoDeLiga } from '@/hooks/gamification/useMeuHistoricoDeLiga';
import {
  ROTULO_DO_MOVIMENTO,
  movimentoDeLiga,
  resumoDoHistorico,
} from '@/hooks/gamification/leagueHistoryHelpers';

/** Histórico semanal de liga: posição, XP e promoção/rebaixamento. */
export function LeagueHistoryCard() {
  const { data, isLoading, isError, error } = useMeuHistoricoDeLiga();
  const resumo = resumoDoHistorico(data ?? []);

  return (
    <Card className="glass border-border/40">
      <CardHeader className="pb-2 border-b border-border/30 bg-muted/20">
        <CardTitle className="text-section-title text-sm flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Histórico de Liga
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        {isLoading ? (
          <Skeleton className="h-24" />
        ) : isError ? (
          <p className="text-xs text-destructive">
            Não foi possível carregar o histórico:{' '}
            {error instanceof Error ? error.message : 'erro desconhecido'}
          </p>
        ) : !data?.length ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            O histórico aparece depois do primeiro fechamento semanal da liga.
          </p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {resumo.promocoes} promoções · {resumo.rebaixamentos} rebaixamentos
              {resumo.melhorRank !== null && <> · melhor posição #{resumo.melhorRank}</>}
            </p>
            <ul className="space-y-2">
              {data.map(l => {
                const mov = movimentoDeLiga(l);
                const Icon =
                  mov === 'promovido'
                    ? ArrowUpRight
                    : mov === 'rebaixado'
                      ? ArrowDownRight
                      : Minus;
                return (
                  <li
                    key={l.id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span aria-hidden>{l.leagues?.icon}</span>
                      <span className="truncate">{l.leagues?.name ?? 'Liga'}</span>
                      {l.season_date && (
                        <span className="text-[11px] text-muted-foreground">
                          {format(new Date(`${l.season_date}T12:00:00`), 'dd/MM/yy', {
                            locale: ptBR,
                          })}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      {l.rank_achieved !== null && (
                        <span className="text-xs tabular-nums">#{l.rank_achieved}</span>
                      )}
                      {l.xp_earned !== null && (
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {l.xp_earned} XP
                        </span>
                      )}
                      <Badge
                        variant={
                          mov === 'rebaixado'
                            ? 'destructive'
                            : mov === 'promovido'
                              ? 'secondary'
                              : 'outline'
                        }
                        className="gap-1 text-[10px]"
                      >
                        <Icon className="h-3 w-3" />
                        {ROTULO_DO_MOVIMENTO[mov]}
                      </Badge>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
