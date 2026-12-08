import { TRACKS, formatDateTime, type StageState } from '@/lib/orderTracking/stages';
import {
  deriveTrackingStages,
  trackProgress,
  type TrackingFact,
  type TrackingInput,
} from '@/lib/orderTracking/trackingState';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const STATE_STYLE: Record<StageState, string> = {
  done: 'bg-success/15 border-success text-success',
  current: 'bg-primary/15 border-primary text-primary',
  pending: 'bg-muted border-border text-muted-foreground',
  blocked: 'bg-destructive/15 border-destructive text-destructive',
  unmonitored: 'border-dashed bg-transparent border-border text-muted-foreground',
};

const STATE_NOTE: Record<StageState, string> = {
  done: '',
  current: 'Próximo marco a registrar',
  pending: 'Ainda não registrado',
  blocked: 'Interrompido pelo cancelamento',
  unmonitored: 'Acontece fora deste sistema',
};

const TRACK_ACCENT: Record<string, string> = {
  operational: 'text-primary',
  financial: 'text-success',
  post_sale: 'text-warning',
};

const LEGEND: Array<{ state: StageState; label: string }> = [
  { state: 'done', label: 'Concluído' },
  { state: 'current', label: 'Próximo marco' },
  { state: 'pending', label: 'Pendente' },
  { state: 'blocked', label: 'Cancelado' },
  { state: 'unmonitored', label: 'Outro sistema' },
];

interface Props {
  status: TrackingInput['status'];
  events: TrackingInput['events'];
  nps?: TrackingInput['nps'];
}

export function OrderTrackingBoard({ status, events, nps }: Props) {
  const facts = deriveTrackingStages({ status, events, nps });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ciclo do pedido em trilhas</CardTitle>
        <p className="text-sm text-muted-foreground">
          Cada marco mostra a data registrada neste sistema. Etapas produzidas pelo
          Supply, Design ou Finance aparecem como externas.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 md:grid-cols-3">
          {TRACKS.map(track => {
            const Icon = track.icon;
            const progress = trackProgress(track.stages, facts);

            return (
              <section key={track.key} className="space-y-3" aria-label={track.label}>
                <header className="flex items-center gap-2">
                  <Icon className={cn('h-4 w-4', TRACK_ACCENT[track.key])} />
                  <h3 className="font-display text-sm font-semibold">{track.label}</h3>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {progress.done}/{progress.monitored} registrados
                  </span>
                </header>

                <ol className="space-y-2">
                  {track.stages.map(stage => {
                    const StageIcon = stage.icon;
                    const fact = facts[stage.key] as TrackingFact;

                    return (
                      <li key={stage.key} className="flex items-start gap-3">
                        <span
                          className={cn(
                            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                            STATE_STYLE[fact.state]
                          )}
                          title={STATE_NOTE[fact.state] || stage.description}
                        >
                          <StageIcon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'text-sm',
                              fact.state === 'unmonitored'
                                ? 'text-muted-foreground'
                                : 'text-foreground'
                            )}
                          >
                            {stage.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {fact.at ? formatDateTime(fact.at) : STATE_NOTE[fact.state]}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>

        <ul className="flex flex-wrap gap-x-4 gap-y-2 border-t pt-4">
          {LEGEND.map(item => (
            <li
              key={item.state}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                className={cn('h-2.5 w-2.5 rounded-full border', STATE_STYLE[item.state])}
              />
              {item.label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
