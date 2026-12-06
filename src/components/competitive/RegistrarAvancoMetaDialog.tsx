import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AVANCO_MAXIMO,
  AVANCO_MINIMO,
  avancoValido,
  useIncrementGoalProgress,
} from '@/hooks/gamification/useIncrementGoalProgress';

interface Props {
  goalId: string;
  rotuloDaMeta: string;
  progressoAtual: number;
  alvo: number;
}

export function RegistrarAvancoMetaDialog({
  goalId,
  rotuloDaMeta,
  progressoAtual,
  alvo,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('1');
  const registrar = useIncrementGoalProgress();

  const avanco = Number(texto);
  const valido = avancoValido(avanco);
  const previsto = progressoAtual + (valido ? avanco : 0);

  return (
    <Dialog
      open={aberto}
      onOpenChange={proximo => {
        setAberto(proximo);
        if (proximo) setTexto('1');
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          aria-label={`Registrar avanço em ${rotuloDaMeta}`}
        >
          <Plus className="h-3 w-3" /> Registrar avanço
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Registrar avanço — {rotuloDaMeta}</DialogTitle>
          <DialogDescription>
            Quanto somar ao progresso de hoje. De {AVANCO_MINIMO} a {AVANCO_MAXIMO} por
            vez.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="avanco-meta">Avanço</Label>
          <Input
            id="avanco-meta"
            type="number"
            min={AVANCO_MINIMO}
            max={AVANCO_MAXIMO}
            value={texto}
            onChange={e => setTexto(e.target.value)}
          />
          {!valido ? (
            <p className="text-xs text-destructive">
              Informe um número inteiro de {AVANCO_MINIMO} a {AVANCO_MAXIMO}.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              Progresso: {progressoAtual.toLocaleString('pt-BR')} →{' '}
              {previsto.toLocaleString('pt-BR')} de {alvo.toLocaleString('pt-BR')}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setAberto(false)}>
            Cancelar
          </Button>
          <Button
            disabled={!valido || registrar.isPending}
            onClick={() =>
              registrar.mutate({ goalId, avanco }, { onSuccess: () => setAberto(false) })
            }
          >
            {registrar.isPending ? 'Registrando…' : 'Registrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
