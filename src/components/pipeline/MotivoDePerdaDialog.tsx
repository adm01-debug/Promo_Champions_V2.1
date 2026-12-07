import { useEffect, useState } from 'react';
import { TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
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
import { useRegistrarPerda } from '@/hooks/useRegistrarPerda';
import { MOTIVOS_DE_PERDA, validarRegistroDePerda } from './motivoDePerda';

interface Props {
  /** Negócio que acabou de ir para "Perdido"; `null` fecha o diálogo. */
  negocio: { id: string; nome: string; notes?: string | null } | null;
  onFechar: () => void;
}

/**
 * Pergunta por que a venda foi perdida, logo depois de ela ir para "Perdido".
 *
 * O motivo é OBRIGATÓRIO (cartão RB-042, lista do dono: Valor, Prazo,
 * Atendimento, Desistiu da compra): o diálogo não tem "registrar depois" e não
 * fecha por Esc, clique fora ou X. A única saída sem motivo é quando a gravação
 * falha (sem permissão, rede): aí não dá para prender a pessoa numa tela que
 * não consegue salvar, e o erro fica na mensagem.
 *
 * É a única entrada de `sales.loss_reason` / `competitor_name` no sistema. Sem
 * ela, as 275 perdas em produção ficam sem motivo e todo o módulo de win/loss
 * lê linhas que dizem "Não informado".
 */
export const MotivoDePerdaDialog = ({ negocio, onFechar }: Props) => {
  const registrar = useRegistrarPerda();
  const [motivo, setMotivo] = useState('');
  const [falhou, setFalhou] = useState(false);
  const [concorrente, setConcorrente] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    if (negocio) {
      setMotivo('');
      setFalhou(false);
      setConcorrente('');
      setObservacao('');
    }
  }, [negocio]);

  const { valido } = validarRegistroDePerda({ motivo, concorrente, observacao });
  const bloquearSaida = (e: Event) => {
    if (!falhou) e.preventDefault();
  };

  const salvar = async () => {
    if (!negocio) return;
    try {
      await registrar.mutateAsync({
        dealId: negocio.id,
        notesAtuais: negocio.notes ?? null,
        motivo,
        concorrente,
        observacao,
      });
      toast.success('Motivo da perda registrado');
      onFechar();
    } catch (e) {
      setFalhou(true);
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(
        msg === 'SEM_PERMISSAO'
          ? 'Sem permissão para registrar a perda desta venda'
          : 'Não foi possível registrar o motivo'
      );
    }
  };

  return (
    <Dialog open={!!negocio} onOpenChange={aberto => !aberto && falhou && onFechar()}>
      <DialogContent
        className={falhou ? 'sm:max-w-lg' : 'sm:max-w-lg [&>button.absolute]:hidden'}
        onEscapeKeyDown={bloquearSaida}
        onInteractOutside={bloquearSaida}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-destructive" /> Por que perdemos?
          </DialogTitle>
          <DialogDescription>
            {negocio?.nome
              ? `"${negocio.nome}" foi para Perdido. `
              : 'O negócio foi para Perdido. '}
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
          {falhou && (
            <Button variant="outline" onClick={onFechar} disabled={registrar.isPending}>
              Fechar sem registrar
            </Button>
          )}
          <Button onClick={salvar} disabled={!valido || registrar.isPending}>
            {registrar.isPending ? 'Registrando…' : 'Registrar motivo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
