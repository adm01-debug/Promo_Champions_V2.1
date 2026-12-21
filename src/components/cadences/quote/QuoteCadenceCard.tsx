import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  CalendarClock,
  User,
  FileText,
  TrendingUp,
  MoreVertical,
  Pause,
  Play,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  differenceInDays,
  format,
  isToday,
  isBefore,
  startOfDay,
  parseISO,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { QuoteCadenceRow } from '@/hooks/cadences/useQuoteCadences';
import { prioridadeOuPadrao, rotuloDaPrioridade } from '@/lib/cadenciaHorasUteis';
import {
  usePauseQuoteCadence,
  useResumeQuoteCadence,
  useCancelQuoteCadence,
} from '@/hooks/cadences/useQuoteCadenceMutations';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

import { formatBRL } from '@/lib/money';
interface Props {
  row: QuoteCadenceRow;
  totalSteps?: number;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

const statusVariant: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  paused: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  completed: 'bg-primary/15 text-primary border-primary/30',
  cancelled: 'bg-destructive/15 text-destructive border-destructive/30',
};

/** RB-043: a prioridade define a régua de retornos (Alta 4/24/48 h úteis). */
const prioridadeVariant: Record<string, string> = {
  alta: 'bg-destructive/15 text-destructive border-destructive/30',
  media: 'bg-muted text-muted-foreground border-border',
  baixa: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
};

export function QuoteCadenceCard({
  row,
  totalSteps = 5,
  selected,
  onToggleSelect,
}: Props) {
  const q = row.quote;
  const daysSinceSent = q?.sent_at
    ? differenceInDays(new Date(), parseISO(q.sent_at))
    : null;
  const progress = Math.min((row.current_step / totalSteps) * 100, 100);
  const formatted = q?.total_value ? formatBRL(q.total_value, { decimals: 2 }) : '—';

  const reducedMotion = usePrefersReducedMotion();

  const nextDate = row.next_action_date ? parseISO(row.next_action_date) : null;
  const isActionToday = nextDate ? isToday(nextDate) : false;
  const isOverdue =
    nextDate && row.status === 'active'
      ? isBefore(nextDate, startOfDay(new Date()))
      : false;
  const overdueDays = isOverdue && nextDate ? differenceInDays(new Date(), nextDate) : 0;

  const pause = usePauseQuoteCadence();
  const resume = useResumeQuoteCadence();
  const cancel = useCancelQuoteCadence();

  const stop = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const isFinal = row.status === 'completed' || row.status === 'cancelled';

  const prioridade = prioridadeOuPadrao(row.prioridade);

  const urgencyBorder = isOverdue
    ? 'border-destructive/60 shadow-destructive/10'
    : isActionToday && !reducedMotion
      ? 'border-primary/60 animate-pulse'
      : '';

  return (
    <Card
      className={`glass border-border/50 hover:border-primary/50 transition-colors ${urgencyBorder} ${selected ? 'border-primary ring-2 ring-primary/30' : ''}`}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {onToggleSelect && (
              <span onClick={stop} className="pt-0.5">
                <Checkbox
                  checked={!!selected}
                  onCheckedChange={() => onToggleSelect(row.id)}
                  aria-label={`Selecionar cadência de ${q?.client_name ?? 'cliente'}`}
                />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <FileText className="h-3 w-3" />
                <span>{q?.quote_number ?? 'Orçamento'}</span>
              </div>
              <h3 className="font-display font-semibold truncate">
                {q?.client_name ?? 'Cliente'}
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">{formatted}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge
              variant="outline"
              className={prioridadeVariant[prioridade] ?? ''}
              aria-label={`Prioridade do follow-up: ${rotuloDaPrioridade(row.prioridade)}`}
            >
              {rotuloDaPrioridade(row.prioridade)}
            </Badge>
            <Badge variant="outline" className={statusVariant[row.status] ?? ''}>
              {row.status}
            </Badge>
            {isOverdue && (
              <Badge variant="destructive" className="gap-1 text-[10px] px-1.5">
                <AlertTriangle className="h-3 w-3" />
                {overdueDays}d
              </Badge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={stop}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label={`Ações do orçamento ${q?.client_name ?? 'cliente'}`}
                >
                  <MoreVertical className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44" onClick={stop}>
                {row.status === 'active' && (
                  <DropdownMenuItem
                    onSelect={e => {
                      e.preventDefault();
                      pause.mutate(row.id);
                    }}
                  >
                    <Pause className="h-3.5 w-3.5 mr-2" />
                    Pausar
                  </DropdownMenuItem>
                )}
                {row.status === 'paused' && (
                  <DropdownMenuItem
                    onSelect={e => {
                      e.preventDefault();
                      resume.mutate(row.id);
                    }}
                  >
                    <Play className="h-3.5 w-3.5 mr-2" />
                    Retomar
                  </DropdownMenuItem>
                )}
                {!isFinal && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={e => {
                        e.preventDefault();
                        cancel.mutate(row.id);
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-2" />
                      Cancelar
                    </DropdownMenuItem>
                  </>
                )}
                {isFinal && (
                  <DropdownMenuItem disabled>Sem ações disponíveis</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Etapa {row.current_step} de {totalSteps}
            </span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/30">
          <div className="flex items-center gap-1.5">
            <User className="h-3 w-3" />
            <span className="truncate max-w-[120px]">{q?.seller_name ?? '—'}</span>
          </div>
          {row.next_action_date && (
            <div className="flex items-center gap-1.5">
              <CalendarClock className="h-3 w-3" />
              <span>
                {format(parseISO(row.next_action_date), 'dd MMM', { locale: ptBR })}
              </span>
            </div>
          )}
          {daysSinceSent !== null && (
            <div className="flex items-center gap-1.5">
              <TrendingUp className="h-3 w-3" />
              <span>{daysSinceSent}d</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
