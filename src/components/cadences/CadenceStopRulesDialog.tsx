import { useEffect, useState } from 'react';
import { Settings2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  horaParaInput,
  useUpdateCadenceRegras,
  type CadenceRegras,
} from '@/hooks/cadences/useCadenceVersions';

const DIAS: { valor: number; rotulo: string }[] = [
  { valor: 1, rotulo: 'Seg' },
  { valor: 2, rotulo: 'Ter' },
  { valor: 3, rotulo: 'Qua' },
  { valor: 4, rotulo: 'Qui' },
  { valor: 5, rotulo: 'Sex' },
  { valor: 6, rotulo: 'Sáb' },
  { valor: 7, rotulo: 'Dom' },
];

export interface CadenceComRegras {
  id: string;
  name: string;
  stop_on_reply?: boolean | null;
  stop_on_won?: boolean | null;
  stop_on_lost?: boolean | null;
  stop_on_unsubscribe?: boolean | null;
  allowed_start?: string | null;
  allowed_end?: string | null;
  allowed_weekdays?: number[] | null;
  timezone?: string | null;
}

interface CadenceStopRulesDialogProps {
  cadence: CadenceComRegras;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function regrasDaCadencia(cadence: CadenceComRegras): CadenceRegras {
  return {
    stop_on_reply: cadence.stop_on_reply ?? true,
    stop_on_won: cadence.stop_on_won ?? true,
    stop_on_lost: cadence.stop_on_lost ?? true,
    stop_on_unsubscribe: cadence.stop_on_unsubscribe ?? true,
    allowed_start: horaParaInput(cadence.allowed_start, '08:00'),
    allowed_end: horaParaInput(cadence.allowed_end, '18:00'),
    allowed_weekdays: cadence.allowed_weekdays ?? [1, 2, 3, 4, 5],
    timezone: cadence.timezone ?? 'America/Sao_Paulo',
  };
}

export function CadenceStopRulesDialog({
  cadence,
  open,
  onOpenChange,
}: CadenceStopRulesDialogProps) {
  const [regras, setRegras] = useState<CadenceRegras>(() => regrasDaCadencia(cadence));
  const salvar = useUpdateCadenceRegras();

  useEffect(() => {
    if (open) setRegras(regrasDaCadencia(cadence));
  }, [open, cadence]);

  const alternarDia = (dia: number) => {
    setRegras(atual => ({
      ...atual,
      allowed_weekdays: atual.allowed_weekdays.includes(dia)
        ? atual.allowed_weekdays.filter(d => d !== dia)
        : [...atual.allowed_weekdays, dia].sort((a, b) => a - b),
    }));
  };

  const enviar = () => {
    salvar.mutate(
      { cadenceId: cadence.id, ...regras },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  const janelaInvalida = regras.allowed_start >= regras.allowed_end;
  const semDia = regras.allowed_weekdays.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" />
            Regras da cadência
          </DialogTitle>
          <DialogDescription>
            {cadence.name} — quando a cadência para e em que horário pode enviar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Parar quando
            </p>
            {(
              [
                ['stop_on_reply', 'O cliente respondeu'],
                ['stop_on_won', 'O negócio foi ganho'],
                ['stop_on_lost', 'O negócio foi perdido'],
                ['stop_on_unsubscribe', 'O cliente pediu descadastro'],
              ] as const
            ).map(([campo, rotulo]) => (
              <div key={campo} className="flex items-center justify-between gap-3">
                <Label htmlFor={`${cadence.id}-${campo}`} className="text-sm font-normal">
                  {rotulo}
                </Label>
                <Switch
                  id={`${cadence.id}-${campo}`}
                  checked={regras[campo]}
                  onCheckedChange={valor =>
                    setRegras(atual => ({ ...atual, [campo]: valor }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Horário permitido para envio
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={`${cadence.id}-inicio`}>Início</Label>
                <Input
                  id={`${cadence.id}-inicio`}
                  type="time"
                  value={regras.allowed_start}
                  onChange={e =>
                    setRegras(atual => ({ ...atual, allowed_start: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${cadence.id}-fim`}>Fim</Label>
                <Input
                  id={`${cadence.id}-fim`}
                  type="time"
                  value={regras.allowed_end}
                  onChange={e =>
                    setRegras(atual => ({ ...atual, allowed_end: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DIAS.map(dia => {
                const ativo = regras.allowed_weekdays.includes(dia.valor);
                return (
                  <Button
                    key={dia.valor}
                    type="button"
                    size="sm"
                    variant={ativo ? 'default' : 'outline'}
                    className="h-7 px-2 text-xs"
                    aria-pressed={ativo}
                    onClick={() => alternarDia(dia.valor)}
                  >
                    {dia.rotulo}
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Fuso: {regras.timezone}</p>
          </div>

          {(janelaInvalida || semDia) && (
            <p className="text-xs text-destructive">
              {janelaInvalida
                ? 'O início precisa ser antes do fim.'
                : 'Escolha ao menos um dia da semana.'}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={enviar}
            disabled={salvar.isPending || janelaInvalida || semDia}
          >
            {salvar.isPending ? 'Salvando...' : 'Salvar versão nova'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
