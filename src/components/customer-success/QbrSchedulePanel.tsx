import { useState } from 'react';
import { format } from 'date-fns';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import {
  QBR_FREQUENCIES,
  QBR_FREQUENCY_LABELS,
  proximaQbr,
  useDeleteQbr,
  useQbrSchedules,
  useSaveQbr,
  type QbrFrequency,
  type QbrSchedule,
} from '@/hooks/customer-success/useRenewalsQbr';
import { CsAccountOwnerFields } from './CsAccountOwnerFields';

interface FormState {
  accountId: string;
  ownerId: string;
  frequency: QbrFrequency;
  lastDate: string;
  autoGenerate: boolean;
  isActive: boolean;
}

const FORM_VAZIO: FormState = {
  accountId: '',
  ownerId: '',
  frequency: 'quarterly',
  lastDate: '',
  autoGenerate: true,
  isActive: true,
};

function formDaAgenda(q: QbrSchedule): FormState {
  return {
    accountId: q.account_id,
    ownerId: q.owner_salesperson_id ?? '',
    frequency: q.frequency,
    lastDate: q.last_qbr_at ?? '',
    autoGenerate: q.auto_generate,
    isActive: q.is_active,
  };
}

export function QbrSchedulePanel() {
  const { data, isLoading, error } = useQbrSchedules();
  const salvar = useSaveQbr();
  const excluir = useDeleteQbr();

  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(FORM_VAZIO);
  const [paraExcluir, setParaExcluir] = useState<QbrSchedule | null>(null);

  const agendas = data ?? [];
  // O campo de data aceita ano com 5 ou 6 dígitos, que o date-fns não interpreta.
  const proxima = /^\d{4}-/.test(form.lastDate)
    ? proximaQbr(form.lastDate, form.frequency)
    : null;
  const valido = !!form.accountId && !!proxima;

  const abrirNova = () => {
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setAberto(true);
  };

  const abrirEdicao = (q: QbrSchedule) => {
    setEditandoId(q.id);
    setForm(formDaAgenda(q));
    setAberto(true);
  };

  const submeter = () => {
    if (!valido) return;
    salvar.mutate(
      {
        id: editandoId ?? undefined,
        input: {
          account_id: form.accountId,
          owner_salesperson_id: form.ownerId || null,
          frequency: form.frequency,
          last_qbr_at: form.lastDate,
          next_qbr_at: proxima,
          auto_generate: form.autoGenerate,
          is_active: form.isActive,
        },
      },
      { onSuccess: () => setAberto(false) }
    );
  };

  return (
    <Card className="glass border-border/50">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-section-title text-sm">Agenda de QBR</CardTitle>
        <Button size="sm" onClick={abrirNova}>
          <Plus className="h-4 w-4 mr-2" />
          Nova agenda
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : error ? (
          <p className="text-sm text-destructive text-center py-8">
            Não foi possível carregar a agenda de QBR.
          </p>
        ) : agendas.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum QBR agendado ainda.
          </p>
        ) : (
          agendas.map(q => {
            const conta = q.accounts?.name ?? '—';
            return (
              <div
                key={q.id}
                className="border border-border/40 rounded-lg p-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{conta}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">
                    Frequência: {QBR_FREQUENCY_LABELS[q.frequency]} • Último:{' '}
                    {q.last_qbr_at ?? '—'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!q.is_active && (
                    <Badge variant="outline" className="text-[10px]">
                      Inativo
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {q.next_qbr_at ?? 'Não agendado'}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Editar QBR de ${conta}`}
                    onClick={() => abrirEdicao(q)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Excluir QBR de ${conta}`}
                    onClick={() => setParaExcluir(q)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </CardContent>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editandoId ? 'Editar agenda de QBR' : 'Nova agenda de QBR'}
            </DialogTitle>
            <DialogDescription>
              A próxima QBR é calculada pela data da última e pela frequência. Depois de
              cada reunião, atualize a data da última.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <CsAccountOwnerFields
              accountId={form.accountId}
              ownerId={form.ownerId}
              onAccountChange={accountId => setForm(f => ({ ...f, accountId }))}
              onOwnerChange={ownerId => setForm(f => ({ ...f, ownerId }))}
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Frequência</Label>
                <Select
                  value={form.frequency}
                  onValueChange={frequency =>
                    setForm({ ...form, frequency: frequency as QbrFrequency })
                  }
                >
                  <SelectTrigger aria-label="Frequência">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QBR_FREQUENCIES.map(f => (
                      <SelectItem key={f} value={f}>
                        {QBR_FREQUENCY_LABELS[f]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="qbr-ultima">Última QBR (ou início do ciclo)</Label>
                <Input
                  id="qbr-ultima"
                  type="date"
                  max="9999-12-31"
                  value={form.lastDate}
                  onChange={e => setForm({ ...form, lastDate: e.target.value })}
                />
              </div>
            </div>

            {proxima && (
              <p className="text-xs text-muted-foreground">
                Próxima QBR: {proxima}
                {proxima < format(new Date(), 'yyyy-MM-dd') &&
                  '. Essa data já passou e não vai para a agenda: informe uma última QBR mais recente.'}
              </p>
            )}

            <div className="flex items-center gap-2">
              <Switch
                id="qbr-auto"
                checked={form.autoGenerate}
                onCheckedChange={autoGenerate => setForm({ ...form, autoGenerate })}
              />
              <Label htmlFor="qbr-auto">Criar o evento na agenda automaticamente</Label>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="qbr-ativo"
                checked={form.isActive}
                onCheckedChange={isActive => setForm({ ...form, isActive })}
              />
              <Label htmlFor="qbr-ativo">Ativo</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button disabled={!valido || salvar.isPending} onClick={submeter}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={paraExcluir !== null}
        onOpenChange={aberta => !aberta && setParaExcluir(null)}
        onConfirm={() => {
          if (paraExcluir) excluir.mutate(paraExcluir.id);
          setParaExcluir(null);
        }}
        title="Excluir agenda de QBR?"
        description={`A agenda de QBR de ${paraExcluir?.accounts?.name ?? 'conta sem nome'} será apagada. Eventos já criados continuam na agenda. Não tem volta.`}
        isDeleting={excluir.isPending}
      />
    </Card>
  );
}
