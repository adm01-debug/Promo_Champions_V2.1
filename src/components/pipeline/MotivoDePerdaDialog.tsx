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
import {
  MOTIVOS_DE_PERDA,
  pedeConcorrente,
  pedeDetalhe,
  validarRegistroDePerda,
} from './motivoDePerda';

interface Props {
  /** Negócio que acabou de ir para "Perdido"; `null` fecha o diálogo. */
  negocio: { id: string; nome: string; notes?: string | null } | null;
  onFechar: () => void;
}

/**
 * Pergunta por que a venda foi perdida, logo depois de ela ir para "Perdido".
 *
 * Aparece DEPOIS da transição, não antes: a venda já está perdida quando o
 * diálogo abre, então fechar sem responder não trava o trabalho de ninguém —
 * só deixa o motivo em branco, como era antes desta tela existir.
 *
 * É a única entrada de `sales.loss_reason` / `competitor_name` no sistema. Sem
 * ela, as 275 perdas em produção ficam sem motivo e todo o módulo de win/loss
 * lê linhas que dizem "Não informado".
 */
export const MotivoDePerdaDialog = ({ negocio, onFechar }: Props) => {
  const registrar = useRegistrarPerda();
  const [motivo, setMotivo] = useState('');
  const [detalhe, setDetalhe] = useState('');
  const [concorrente, setConcorrente] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    if (negocio) {
      setMotivo('');
      setDetalhe('');
      setConcorrente('');
      setObservacao('');
    }
  }, [negocio]);

  const { valido, erros } = validarRegistroDePerda({
    motivo,
    detalhe,
    concorrente,
    observacao,
  });

  const salvar = async () => {
    if (!negocio) return;
    try {
      await registrar.mutateAsync({
        dealId: negocio.id,
        notesAtuais: negocio.notes ?? null,
        motivo,
        detalhe,
        concorrente,
        observacao,
      });
      toast.success('Motivo da perda registrado');
      onFechar();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(
        msg === 'SEM_PERMISSAO'
          ? 'Sem permissão para registrar a perda desta venda'
          : 'Não foi possível registrar o motivo'
      );
    }
  };

  return (
    <Dialog open={!!negocio} onOpenChange={aberto => !aberto && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-destructive" /> Por que perdemos?
          </DialogTitle>
          <DialogDescription>
            {negocio?.nome
              ? `"${negocio.nome}" foi para Perdido. `
              : 'O negócio foi para Perdido. '}
            O motivo é o que alimenta a análise de ganhos e perdas — sem ele, a tela de
            win/loss não tem o que mostrar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="motivo-da-perda">Motivo</Label>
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

          {pedeConcorrente(motivo) && (
            <div className="space-y-1">
              <Label htmlFor="concorrente-da-perda">Quem levou o negócio</Label>
              <Input
                id="concorrente-da-perda"
                value={concorrente}
                onChange={e => setConcorrente(e.target.value)}
                placeholder="Nome do concorrente"
              />
              {erros.concorrente && (
                <p className="text-xs text-destructive">{erros.concorrente}</p>
              )}
            </div>
          )}

          {pedeDetalhe(motivo) && (
            <div className="space-y-1">
              <Label htmlFor="detalhe-da-perda">Qual foi o motivo</Label>
              <Input
                id="detalhe-da-perda"
                value={detalhe}
                onChange={e => setDetalhe(e.target.value)}
                placeholder="Ex.: empresa encerrou as atividades"
              />
              {erros.detalhe && (
                <p className="text-xs text-destructive">{erros.detalhe}</p>
              )}
            </div>
          )}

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
          <Button variant="outline" onClick={onFechar} disabled={registrar.isPending}>
            Registrar depois
          </Button>
          <Button onClick={salvar} disabled={!valido || registrar.isPending}>
            {registrar.isPending ? 'Registrando…' : 'Registrar motivo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
