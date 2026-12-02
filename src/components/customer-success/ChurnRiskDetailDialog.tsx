import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, ShieldAlert, Zap, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { type AccountHealth } from '@/hooks/useCustomerSuccess';
import { useAgendarRetencao } from '@/hooks/customer-success/useAgendarRetencao';

interface Props {
  account: AccountHealth | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChurnRiskDetailDialog({ account, open, onOpenChange }: Props) {
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const agendar = useAgendarRetencao();

  if (!account) return null;

  const fatores = account.health_factors ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] glass border-primary/20 p-0 overflow-hidden">
        <DialogHeader className="p-6 bg-primary/5 border-b border-primary/10">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <div>
              <DialogTitle className="text-section-title">
                {account.account_name}
              </DialogTitle>
              <DialogDescription className="text-destructive font-semibold">
                Análise de Risco Crítico via IA
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Health Score
              </span>
              <span className="text-2xl font-black font-display text-destructive">
                {account.health_score}%
              </span>
            </div>
            <Progress value={account.health_score} className="h-3 bg-destructive/10" />
            {/* Aqui dizia "Este score está {100 - health_score}% abaixo do
                benchmark para o tier X". Nao era comparacao com benchmark
                nenhum: era o complemento do proprio score, apresentado como se
                fosse distancia de uma referencia por tier que nao existe. */}
            <p className="text-xs text-muted-foreground">
              Tier {account.tier} · risco de churn {account.churn_risk}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Fatores de Churn Detectados
            </h4>
            {/* Eram tres fatores FIXOS no componente: "-42% vs mes anterior",
                "Score 0.22" e um texto sobre "as ultimas 2 chamadas gravadas"
                que ninguem leu. A edge function customer-success-hub devolve
                `health_factors` calculados por conta — e esses que entram
                aqui. */}
            <div className="space-y-2">
              {fatores.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Nenhum fator de saúde medido para esta conta.
                </p>
              ) : (
                fatores.map(f => (
                  <RiskFactor
                    key={f.label}
                    label={f.label}
                    value={f.value}
                    status={f.status}
                  />
                ))
              )}
              <RiskFactor
                label="Dias sem atividade"
                value={`${account.days_since_last_activity} dias`}
                status={
                  account.days_since_last_activity > 30
                    ? 'bad'
                    : account.days_since_last_activity > 14
                      ? 'warning'
                      : 'good'
                }
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Zap className="size-4" />
              {/* O titulo era "Plano de Recuperacao IA". Nao ha IA nem plano:
                  `recommended_action` e a MESMA frase constante para toda conta
                  (customer-success-hub/index.ts:114). O rotulo agora diz o que
                  o campo e; tornar a acao de verdade por conta esta nos
                  proximos passos da PR. */}
              <h4 className="text-xs font-bold uppercase tracking-widest">
                Ação recomendada
              </h4>
            </div>
            <p className="text-sm font-medium leading-relaxed">
              {account.recommended_action}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="space-y-1">
                <Label htmlFor="retencao-data" className="text-[10px] uppercase">
                  Data
                </Label>
                <Input
                  id="retencao-data"
                  type="date"
                  value={data}
                  onChange={e => setData(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="retencao-hora" className="text-[10px] uppercase">
                  Hora (opcional)
                </Label>
                <Input
                  id="retencao-hora"
                  type="time"
                  value={hora}
                  onChange={e => setHora(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <Button
              className="w-full h-9 text-xs font-bold gap-2"
              disabled={!data || agendar.isPending}
              onClick={() =>
                agendar.mutate({
                  accountName: account.account_name,
                  dueDate: data,
                  dueTime: hora || undefined,
                  observacao: account.recommended_action,
                })
              }
              title={data ? undefined : 'Escolha a data da call'}
            >
              {agendar.isPending ? 'Agendando...' : 'Agendar Call de Retenção'}
              <ArrowRight className="size-3" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Um fator de saude da conta. A cor sai do `status` que a edge function
 * calculou — antes todo fator era pintado de vermelho, inclusive os bons.
 */
function RiskFactor({
  label,
  value,
  status,
}: {
  label: string;
  value: string | number;
  status: 'good' | 'warning' | 'bad';
}) {
  const tom = {
    good: {
      chip: 'bg-status-success/10 text-status-success',
      borda: 'hover:border-status-success/30',
    },
    warning: {
      chip: 'bg-status-warning/10 text-status-warning',
      borda: 'hover:border-status-warning/30',
    },
    bad: {
      chip: 'bg-destructive/10 text-destructive',
      borda: 'hover:border-destructive/30',
    },
  }[status];

  return (
    <div
      className={cn(
        'flex items-center gap-4 p-3 rounded-xl bg-background/40 border border-border/50 transition-all',
        tom.borda
      )}
    >
      <div className={cn('p-2 rounded-lg h-fit', tom.chip)}>
        <Activity className="size-4" />
      </div>
      <div className="flex items-center justify-between gap-2 flex-1">
        <p className="text-xs font-bold">{label}</p>
        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', tom.chip)}>
          {value}
        </Badge>
      </div>
    </div>
  );
}
