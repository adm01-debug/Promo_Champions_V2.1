import { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateSLAPolicy } from '@/hooks/useSLATracking';

interface NovaPoliticaSLADialogProps {
  aberto: boolean;
  onAbertoChange: (aberto: boolean) => void;
  /** Rótulos dos estágios que a avaliação de SLA conhece. */
  rotulosDeEstagio: Record<string, string>;
  /** Estágios que já têm política: ficam desabilitados no select. */
  estagiosJaCadastrados: string[];
}

/**
 * Cadastro de política de SLA. Só os campos que a RPC check_sla_violations
 * consome: estágio, faixa de aviso, limite máximo e se está ativa (description
 * é só para o gestor se lembrar do motivo). created_by não entra porque a
 * avaliação não usa.
 */
export function NovaPoliticaSLADialog({
  aberto,
  onAbertoChange,
  rotulosDeEstagio,
  estagiosJaCadastrados,
}: NovaPoliticaSLADialogProps) {
  const criar = useCreateSLAPolicy();
  const [estagio, setEstagio] = useState('');
  const [aviso, setAviso] = useState('48');
  const [limite, setLimite] = useState('72');
  const [ativa, setAtiva] = useState(true);
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  function limpar() {
    setEstagio('');
    setAviso('48');
    setLimite('72');
    setAtiva(true);
    setDescricao('');
    setErro(null);
  }

  function enviar() {
    const horasDeAviso = Number(aviso);
    const horasLimite = Number(limite);

    if (!estagio) {
      setErro('Escolha o estágio do funil.');
      return;
    }
    if (!Number.isFinite(horasDeAviso) || !Number.isFinite(horasLimite)) {
      setErro('Informe as horas em números.');
      return;
    }
    if (horasDeAviso < 1 || horasLimite < 1) {
      setErro('As horas precisam ser no mínimo 1.');
      return;
    }
    if (horasDeAviso >= horasLimite) {
      setErro('O aviso tem de vir antes do limite máximo.');
      return;
    }

    setErro(null);
    criar.mutate(
      {
        stage: estagio,
        warning_hours: Math.trunc(horasDeAviso),
        max_hours: Math.trunc(horasLimite),
        is_active: ativa,
        description: descricao.trim() === '' ? null : descricao.trim(),
      },
      {
        onSuccess: () => {
          limpar();
          onAbertoChange(false);
        },
      }
    );
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={proximo => {
        if (!proximo) limpar();
        onAbertoChange(proximo);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova política de SLA</DialogTitle>
          <DialogDescription>
            Define em quantas horas um negócio parado nesse estágio vira alerta e depois
            violação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sla-estagio">Estágio do funil</Label>
            <Select value={estagio} onValueChange={setEstagio}>
              <SelectTrigger id="sla-estagio">
                <SelectValue placeholder="Escolha o estágio" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(rotulosDeEstagio).map(([valor, rotulo]) => (
                  <SelectItem
                    key={valor}
                    value={valor}
                    disabled={estagiosJaCadastrados.includes(valor)}
                  >
                    {rotulo}
                    {estagiosJaCadastrados.includes(valor) ? ' (já cadastrado)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sla-aviso">Aviso (horas)</Label>
              <Input
                id="sla-aviso"
                type="number"
                min={1}
                value={aviso}
                onChange={ev => setAviso(ev.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sla-limite">Limite máximo (horas)</Label>
              <Input
                id="sla-limite"
                type="number"
                min={1}
                value={limite}
                onChange={ev => setLimite(ev.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sla-descricao">Descrição (opcional)</Label>
            <Textarea
              id="sla-descricao"
              rows={2}
              placeholder="Ex.: lead novo deve ser contatado em até 3 dias"
              value={descricao}
              onChange={ev => setDescricao(ev.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/40 p-3">
            <div>
              <Label htmlFor="sla-ativa">Ativa</Label>
              <p className="text-xs text-muted-foreground">
                Política inativa não entra no escaneamento.
              </p>
            </div>
            <Switch id="sla-ativa" checked={ativa} onCheckedChange={setAtiva} />
          </div>

          {erro && <p className="text-sm text-destructive">{erro}</p>}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onAbertoChange(false)}
            disabled={criar.isPending}
          >
            Cancelar
          </Button>
          <Button onClick={enviar} disabled={criar.isPending}>
            {criar.isPending ? 'Salvando...' : 'Criar política'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
