import { Gift } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getLocalISODate } from '@/utils/dateHelpers';
import { useMeusCheckinsDaArena } from '@/hooks/race/useMeusCheckinsDaArena';
import { calcularSequencia, proximoMarco, ultimosDias } from '@/hooks/race/checkinStreak';

/** Faixa dos últimos 14 dias de check-in + próximo marco de recompensa. */
export function CheckinStreakStrip({ seasonId }: { seasonId: string | undefined }) {
  const { data, isLoading, isError } = useMeusCheckinsDaArena(seasonId);
  if (isLoading) return <div className="h-12 rounded-lg bg-muted/40 animate-pulse" />;
  if (isError) {
    return (
      <p className="text-xs text-muted-foreground">
        Não foi possível carregar seu histórico de check-ins.
      </p>
    );
  }
  const hoje = getLocalISODate();
  const datas = data ?? [];
  if (datas.length === 0) {
    return (
      <p className="text-xs text-muted-foreground text-center">
        Seu primeiro check-in começa a sequência de hoje.
      </p>
    );
  }
  const { streak } = calcularSequencia(datas, hoje);
  const proximo = proximoMarco(streak);
  return (
    <div className="space-y-2">
      <div className="flex gap-1" role="img" aria-label="Check-ins dos últimos 14 dias">
        {ultimosDias(datas, hoje, 14).map(d => (
          <span
            key={d.data}
            title={d.data}
            className={cn('h-3 flex-1 rounded-sm', d.feito ? 'bg-warning' : 'bg-muted')}
          />
        ))}
      </div>
      {proximo ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Gift className="h-3.5 w-3.5 text-warning" />
          Faltam {proximo.faltam} {proximo.faltam === 1 ? 'dia' : 'dias'} para +
          {proximo.xp} XP ({proximo.dias} dias seguidos)
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Todos os marcos de sequência alcançados.
        </p>
      )}
    </div>
  );
}
