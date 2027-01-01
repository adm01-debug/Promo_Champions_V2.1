import { useEffect, useState } from 'react';
import { TrendingDown } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  MOTIVOS_DE_PERDA,
  validarRegistroDePerda,
  type RegistroDePerda,
} from './motivoDePerda';

interface Props {
  /** Negócio a caminho de "Perdido" (ou o lote selecionado); `null` fecha o diálogo. */
  negocio: { id: string; nome: string; notes?: string | null } | null;
  onFechar: () => void;
  /** Registro confirmado: o board move a venda / o lote com o motivo junto. */
  onRegistrado?: (registro: RegistroDePerda) => void;
}

/**
 * Pergunta por que a venda foi perdida, ANTES de ela ir para "Perdido": o
 * banco recusa orçamento indo a Perdido sem um dos 7 motivos, e o motivo é
 * gravado junto com a transição.
 *
 * O motivo é OBRIGATÓRIO (cartão RB-042, lista de 7 motivos do
 * dono): o diálogo não tem "registrar depois" e não
 * fecha por Esc, clique fora ou X. A única saída sem motivo é quando a gravação
 * falha (sem permissão, rede): aí não dá para prender a pessoa numa tela que
 * não consegue salvar, e o erro fica na mensagem.
 *
 * Não grava nada: devolve o motivo por `onRegistrado`. O board move o cartão
 * único (transition_sale_status com p_loss_reason) ou o lote
 * (bulk_transition_sale_status com p_loss_reason).
 */
export const MotivoDePerdaDialog = ({ negocio, onFechar, onRegistrado }: Props) => {
  const [motivo, setMotivo] = useState('');
  const [concorrente, setConcorrente] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    if (negocio) {
      setMotivo('');
      setConcorrente('');
      setObservacao('');
    }
  }, [negocio]);

  const { valido } = validarRegistroDePerda({ motivo, concorrente, observacao });
  const bloquearSaida = (e: Event) => e.preventDefault();

  const salvar = () => {
    if (!negocio) return;
    onRegistrado?.({ motivo, concorrente, observacao });
    onFechar();
  };

  return (
    <Dialog open={!!negocio} onOpenChange={() => undefined}>
      <DialogContent
        className="sm:max-w-lg [&>button.absolute]:hidden"
        onEscapeKeyDown={bloquearSaida}
        onInteractOutside={bloquearSaida}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-destructive" /> Por que perdemos?
          </DialogTitle>
          <DialogDescription>
            {negocio?.nome
              ? `"${negocio.nome}" está indo para Perdido. `
              : 'O negócio está indo para Perdido. '}
            Informe o motivo para concluir: ele alimenta o relatório de perdas por motivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="motivo-da-perda">Motivo (obrigatório)</Label>
            <Select value={motivo} onValueChange={setMotivo}>
              <SelectTrigger id="motivo-da-perda">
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

          <div className="space-y-1">
            <Label
              htmlFor="concorrente-da-perda"
              className="text-xs text-muted-foreground"
            >
              Quem levou o negócio (opcional)
            </Label>
            <Input
              id="concorrente-da-perda"
              value={concorrente}
              onChange={e => setConcorrente(e.target.value)}
              placeholder="Nome do concorrente, se souber"
            />
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="observacao-da-perda"
              className="text-xs text-muted-foreground"
            >
              Observação (opcional)
            </Label>
            <Textarea
              id="observacao-da-perda"
              value={observacao}
              onChange={e => setObservacao(e.target.value)}
              placeholder="O que ajudaria a reverter num próximo negócio parecido"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button onClick={salvar} disabled={!valido}>
            Registrar motivo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
