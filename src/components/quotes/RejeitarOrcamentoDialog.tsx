import { useState } from 'react';
import { XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MOTIVOS_DE_PERDA } from '@/components/pipeline/motivoDePerda';
import { rejeicaoValida } from './rejeicaoDeOrcamento';

interface Props {
  titulo: string;
  /** Chamado só com um motivo da lista do dono. */
  onRejeitar: (motivo: string) => void;
}

/**
 * "Rejeitar" do orçamento com motivo obrigatório (RB-042): a mesma lista da
 * perda no `/pipeline` — Valor, Prazo, Atendimento, Desistiu da compra.
 */
export const RejeitarOrcamentoDialog = ({ titulo, onRejeitar }: Props) => {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');

  const confirmar = () => {
    if (!rejeicaoValida('rejected', motivo)) return;
    onRejeitar(motivo);
    setAberto(false);
  };

  return (
    <Dialog
      open={aberto}
      onOpenChange={a => {
        setAberto(a);
        if (a) setMotivo('');
      }}
    >
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="gap-1 text-xs text-destructive border-destructive/30"
        >
          <XCircle className="h-3 w-3" />
          Rejeitar
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rejeitar orçamento</DialogTitle>
          <DialogDescription>
            Por que o cliente não fechou "{titulo}"? O motivo é obrigatório.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="motivo-da-rejeicao">Motivo (obrigatório)</Label>
          <Select value={motivo} onValueChange={setMotivo}>
            <SelectTrigger id="motivo-da-rejeicao">
              <SelectValue placeholder="Escolha o motivo" />
            </SelectTrigger>
            <SelectContent>
              {MOTIVOS_DE_PERDA.map(m => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => setAberto(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={confirmar}
            disabled={!rejeicaoValida('rejected', motivo)}
          >
            Rejeitar orçamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
