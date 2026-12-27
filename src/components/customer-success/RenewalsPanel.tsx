import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';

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
import { Textarea } from '@/components/ui/textarea';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import {
  RENEWAL_STATUSES,
  useDeleteRenewal,
  useRenewals,
  useSaveRenewal,
  type Renewal,
  type RenewalStatus,
} from '@/hooks/customer-success/useRenewalsQbr';
import { CsAccountOwnerFields } from './CsAccountOwnerFields';
import {
  RENEWAL_STATUS_LABEL,
  daysUntil,
  formatBRL,
  renewalSemaphore,
} from './cs360Helpers';

const SEMA_BG: Record<string, string> = {
  green: 'bg-success/15 text-success border-success/30',
  yellow: 'bg-warning/15 text-warning border-warning/30',
  orange: 'bg-warning/20 text-warning border-warning/40',
  red: 'bg-destructive/15 text-destructive border-destructive/30',
  gray: 'bg-muted text-muted-foreground border-border',
};

interface FormState {
  accountId: string;
  ownerId: string;
  value: string;
  date: string;
  noticeDays: string;
  autoRenew: boolean;
  status: RenewalStatus;
  notes: string;
}

const FORM_VAZIO: FormState = {
  accountId: '',
  ownerId: '',
  value: '',
  date: '',
  noticeDays: '30',
  autoRenew: false,
  status: 'upcoming',
  notes: '',
};

function formDaRenovacao(r: Renewal): FormState {
  return {
    accountId: r.account_id,
    ownerId: r.owner_salesperson_id ?? '',
    value: String(r.contract_value),
    date: r.renewal_date,
    noticeDays: String(r.notice_period_days),
    autoRenew: r.auto_renew,
    status: r.status,
    notes: r.notes ?? '',
  };
}

export function RenewalsPanel() {
  const { data, isLoading, error } = useRenewals();
  const salvar = useSaveRenewal();
  const excluir = useDeleteRenewal();

  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(FORM_VAZIO);
  const [paraExcluir, setParaExcluir] = useState<Renewal | null>(null);

  const renovacoes = data ?? [];
  const valor = Number(form.value);
  const aviso = Number(form.noticeDays);
  const valido =
    !!form.accountId &&
    // Ano com 5+ dígitos grava no banco e derruba o gráfico do CS 360.
    /^\d{4}-/.test(form.date) &&
    form.value.trim() !== '' &&
    valor >= 0 &&
    Number.isInteger(aviso) &&
    aviso >= 0;

  const abrirNova = () => {
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setAberto(true);
  };

  const abrirEdicao = (r: Renewal) => {
    setEditandoId(r.id);
    setForm(formDaRenovacao(r));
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
          contract_value: valor,
          renewal_date: form.date,
          notice_period_days: aviso,
          auto_renew: form.autoRenew,
          status: form.status,
          notes: form.notes.trim() || null,
        },
      },
      { onSuccess: () => setAberto(false) }
    );
  };

  return (
    <Card className="glass border-border/50">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-section-title text-sm">
          Pipeline de renovação
        </CardTitle>
        <Button size="sm" onClick={abrirNova}>
          <Plus className="h-4 w-4 mr-2" />
          Nova renovação
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : error ? (
          <p className="text-sm text-destructive text-center py-8">
            Não foi possível carregar as renovações.
          </p>
        ) : renovacoes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhuma renovação cadastrada ainda.
          </p>
        ) : (
          renovacoes.map(r => {
            const d = daysUntil(r.renewal_date);
            const conta = r.accounts?.name ?? '—';
            return (
              <div
                key={r.id}
                className={`border rounded-lg p-3 flex items-center justify-between gap-3 ${SEMA_BG[renewalSemaphore(d)]}`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{conta}</div>
                  <div className="text-[10px] opacity-80 font-mono uppercase">
                    {r.renewal_date} • {d !== null ? `${d}d` : '—'} •{' '}
                    {RENEWAL_STATUS_LABEL[r.status]}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="font-bold text-sm">
                    {formatBRL(Number(r.contract_value))}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Editar renovação de ${conta}`}
                    onClick={() => abrirEdicao(r)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Excluir renovação de ${conta}`}
                    onClick={() => setParaExcluir(r)}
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
              {editandoId ? 'Editar renovação' : 'Nova renovação'}
            </DialogTitle>
            <DialogDescription>
              Contrato a renovar. A automação avisa o responsável nos 90 dias anteriores.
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
                <Label htmlFor="rn-valor">Valor do contrato (R$)</Label>
                <Input
                  id="rn-valor"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.value}
                  onChange={e => setForm({ ...form, value: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rn-data">Data de renovação</Label>
                <Input
                  id="rn-data"
                  type="date"
                  max="9999-12-31"
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rn-aviso">Aviso prévio (dias)</Label>
                <Input
                  id="rn-aviso"
                  type="number"
                  min="0"
                  step="1"
                  value={form.noticeDays}
                  onChange={e => setForm({ ...form, noticeDays: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Situação</Label>
                <Select
                  value={form.status}
                  onValueChange={status =>
                    setForm({ ...form, status: status as RenewalStatus })
                  }
                >
                  <SelectTrigger aria-label="Situação">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RENEWAL_STATUSES.map(s => (
                      <SelectItem key={s} value={s}>
                        {RENEWAL_STATUS_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="rn-auto"
                checked={form.autoRenew}
                onCheckedChange={autoRenew => setForm({ ...form, autoRenew })}
              />
              <Label htmlFor="rn-auto">Renovação automática</Label>
            </div>

            <div className="space-y-1">
              <Label htmlFor="rn-notas">Observações</Label>
              <Textarea
                id="rn-notas"
                rows={2}
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
              />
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
        title="Excluir renovação?"
        description={`A renovação de ${paraExcluir?.accounts?.name ?? 'conta sem nome'} em ${paraExcluir?.renewal_date ?? ''} será apagada. Não tem volta.`}
        isDeleting={excluir.isPending}
      />
    </Card>
  );
}
