import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCreatePlaybook } from '@/hooks/usePlaybooks';

/**
 * Etapas aceitas: exatamente as 4 que o PlaybooksManager agrupa. A coluna
 * playbooks.stage é texto livre (não há CHECK no banco), então qualquer outro
 * valor cria um playbook que não aparece em nenhuma aba.
 */
const ETAPAS = [
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualificado' },
  { value: 'proposal', label: 'Proposta' },
  { value: 'negotiation', label: 'Negociação' },
];

interface PlaybookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Etapa já selecionada ao abrir — normalmente a aba ativa do manager. */
  defaultStage: string;
}

const formVazio = (stage: string) => ({ title: '', stage, description: '' });

/** Diálogo de criação de playbook, controlado pelo componente pai. */
export const PlaybookFormDialog = ({
  open,
  onOpenChange,
  defaultStage,
}: PlaybookFormDialogProps) => {
  const [form, setForm] = useState(() => formVazio(defaultStage));
  const create = useCreatePlaybook();

  // O diálogo é controlado de fora: o reset tem de rodar na abertura, senão
  // reabre com o texto da tentativa anterior e com a etapa da primeira aba.
  useEffect(() => {
    if (open) setForm(formVazio(defaultStage));
  }, [open, defaultStage]);

  const submit = async () => {
    try {
      await create.mutateAsync({
        stage: form.stage,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
      });
      onOpenChange(false);
    } catch {
      // erro já exibido via toast no onError do hook; mantém o diálogo aberto
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar playbook</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="playbook-titulo">Título</Label>
            <Input
              id="playbook-titulo"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="ex: Checklist de qualificação"
            />
          </div>
          <div>
            <Label htmlFor="playbook-etapa">Etapa do funil</Label>
            <select
              id="playbook-etapa"
              className="w-full h-10 px-3 rounded-md border border-input bg-background"
              value={form.stage}
              onChange={e => setForm({ ...form, stage: e.target.value })}
            >
              {ETAPAS.map(etapa => (
                <option key={etapa.value} value={etapa.value}>
                  {etapa.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="playbook-descricao">Descrição (opcional)</Label>
            <Textarea
              id="playbook-descricao"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={create.isPending}
          >
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!form.title.trim() || create.isPending}>
            {create.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
