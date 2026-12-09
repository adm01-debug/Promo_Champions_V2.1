import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Play, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { useCustomReports } from '@/hooks/reporting/useCustomReports';
import {
  useAlternarAgendamento,
  useCriarAgendamento,
  useExecucoesDeRelatorio,
  useExecutarAgendamento,
  useRemoverAgendamento,
  useReportSchedules,
  type AgendamentoDeRelatorio,
} from '@/hooks/reporting/useReportSchedules';
import {
  DIAS_DA_SEMANA,
  ROTULO_DA_FREQUENCIA,
  ROTULO_DO_FORMATO,
  listarEmails,
  resumoDaAgenda,
  validarAgendamento,
  type FormatoDoAgendamento,
  type FormularioDeAgendamento,
  type FrequenciaDoAgendamento,
} from './reportSchedulePure';

const quando = (iso: string | null) =>
  iso ? format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—';

const FORM_INICIAL = {
  report_id: '',
  frequency: 'weekly' as FrequenciaDoAgendamento,
  day_of_week: 1 as number | null,
  day_of_month: 1 as number | null,
  time_of_day: '08:00',
  recipientsTexto: '',
  format: 'csv' as FormatoDoAgendamento,
};

export function ReportSchedulesPanel() {
  const agendamentos = useReportSchedules();
  const relatorios = useCustomReports();
  const execucoes = useExecucoesDeRelatorio();
  const criar = useCriarAgendamento();
  const alternar = useAlternarAgendamento();
  const remover = useRemoverAgendamento();
  const executar = useExecutarAgendamento();

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);
  const [paraRemover, setParaRemover] = useState<AgendamentoDeRelatorio | null>(null);

  const nomeDe = useMemo(() => {
    const m = new Map((relatorios.data ?? []).map(r => [r.id, r.name]));
    return (id: string) => m.get(id) ?? 'Relatório removido';
  }, [relatorios.data]);

  const salvar = () => {
    const dados: FormularioDeAgendamento = {
      report_id: form.report_id,
      frequency: form.frequency,
      day_of_week: form.day_of_week,
      day_of_month: form.day_of_month,
      time_of_day: form.time_of_day,
      recipients: listarEmails(form.recipientsTexto),
      format: form.format,
    };
    const erros = validarAgendamento(dados);
    if (erros.length > 0) {
      toast.error(erros[0]);
      return;
    }
    criar.mutate(dados, {
      onSuccess: () => {
        setAberto(false);
        setForm(FORM_INICIAL);
      },
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-base">Agendamentos</CardTitle>
            <CardDescription>
              Frequência, horário, destinatários e formato de cada relatório. "Executar
              agora" gera o arquivo na hora e registra no histórico abaixo. O envio
              automático por e-mail aos destinatários não está ligado a esta lista.
            </CardDescription>
          </div>
          <Button size="sm" className="gap-1" onClick={() => setAberto(true)}>
            <Plus className="h-4 w-4" /> Novo agendamento
          </Button>
        </CardHeader>
        <CardContent>
          {agendamentos.isLoading ? (
            <Skeleton className="h-32" />
          ) : agendamentos.isError ? (
            <p className="text-sm text-destructive">
              Não foi possível carregar os agendamentos:{' '}
              {agendamentos.error instanceof Error
                ? agendamentos.error.message
                : 'erro desconhecido'}
            </p>
          ) : !agendamentos.data?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum agendamento criado.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Relatório</TableHead>
                  <TableHead>Quando</TableHead>
                  <TableHead>Formato</TableHead>
                  <TableHead>Destinatários</TableHead>
                  <TableHead>Próxima</TableHead>
                  <TableHead>Última</TableHead>
                  <TableHead>Ativo</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {agendamentos.data.map(a => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{nomeDe(a.report_id)}</TableCell>
                    <TableCell>{resumoDaAgenda(a)}</TableCell>
                    <TableCell>{ROTULO_DO_FORMATO[a.format] ?? a.format}</TableCell>
                    <TableCell
                      className="max-w-48 truncate"
                      title={a.recipients.join(', ')}
                    >
                      {a.recipients.join(', ') || '—'}
                    </TableCell>
                    <TableCell>{a.is_active ? quando(a.next_run_at) : '—'}</TableCell>
                    <TableCell>{quando(a.last_run_at)}</TableCell>
                    <TableCell>
                      <Switch
                        checked={a.is_active}
                        aria-label={`Ativar agendamento de ${nomeDe(a.report_id)}`}
                        disabled={alternar.isPending}
                        onCheckedChange={() => alternar.mutate(a)}
                      />
                    </TableCell>
                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        disabled={executar.isPending}
                        onClick={() =>
                          executar.mutate({ agendamento: a, nome: nomeDe(a.report_id) })
                        }
                      >
                        <Play className="h-3 w-3" /> Executar agora
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        aria-label="Remover agendamento"
                        onClick={() => setParaRemover(a)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de execuções</CardTitle>
        </CardHeader>
        <CardContent>
          {execucoes.isLoading ? (
            <Skeleton className="h-24" />
          ) : execucoes.isError ? (
            <p className="text-sm text-destructive">
              Não foi possível carregar o histórico:{' '}
              {execucoes.error instanceof Error
                ? execucoes.error.message
                : 'erro desconhecido'}
            </p>
          ) : !execucoes.data?.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma execução registrada ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Relatório</TableHead>
                  <TableHead>Executado em</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Linhas</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                  <TableHead>Erro</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {execucoes.data.map(e => (
                  <TableRow key={e.id}>
                    <TableCell>{nomeDe(e.report_id)}</TableCell>
                    <TableCell>{quando(e.executed_at)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          e.status === 'success'
                            ? 'secondary'
                            : e.status === 'failed'
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        {e.status === 'success'
                          ? 'Sucesso'
                          : e.status === 'failed'
                            ? 'Falhou'
                            : e.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {e.rows_count ?? '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {e.duration_ms === null
                        ? '—'
                        : `${(e.duration_ms / 1000).toFixed(1)}s`}
                    </TableCell>
                    <TableCell
                      className="max-w-64 truncate text-destructive"
                      title={e.error_message ?? ''}
                    >
                      {e.error_message ?? ''}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo agendamento</DialogTitle>
            <DialogDescription>Horário de Brasília.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Relatório</Label>
              <Select
                value={form.report_id}
                onValueChange={v => setForm(f => ({ ...f, report_id: v }))}
              >
                <SelectTrigger aria-label="Relatório">
                  <SelectValue
                    placeholder={
                      relatorios.isLoading ? 'Carregando…' : 'Escolha o relatório'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {(relatorios.data ?? []).map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Frequência</Label>
                <Select
                  value={form.frequency}
                  onValueChange={v =>
                    setForm(f => ({ ...f, frequency: v as FrequenciaDoAgendamento }))
                  }
                >
                  <SelectTrigger aria-label="Frequência">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(ROTULO_DA_FREQUENCIA) as FrequenciaDoAgendamento[]).map(
                      k => (
                        <SelectItem key={k} value={k}>
                          {ROTULO_DA_FREQUENCIA[k]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="horario-agendamento">Horário</Label>
                <Input
                  id="horario-agendamento"
                  type="time"
                  value={form.time_of_day}
                  onChange={e => setForm(f => ({ ...f, time_of_day: e.target.value }))}
                />
              </div>
            </div>
            {form.frequency === 'weekly' && (
              <div className="space-y-1">
                <Label>Dia da semana</Label>
                <Select
                  value={String(form.day_of_week ?? 1)}
                  onValueChange={v => setForm(f => ({ ...f, day_of_week: Number(v) }))}
                >
                  <SelectTrigger aria-label="Dia da semana">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIAS_DA_SEMANA.map((d, i) => (
                      <SelectItem key={d} value={String(i)}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {form.frequency === 'monthly' && (
              <div className="space-y-1">
                <Label htmlFor="dia-do-mes">Dia do mês</Label>
                <Input
                  id="dia-do-mes"
                  type="number"
                  min={1}
                  max={31}
                  value={form.day_of_month ?? ''}
                  onChange={e =>
                    setForm(f => ({
                      ...f,
                      day_of_month: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                />
              </div>
            )}
            <div className="space-y-1">
              <Label>Formato</Label>
              <Select
                value={form.format}
                onValueChange={v =>
                  setForm(f => ({ ...f, format: v as FormatoDoAgendamento }))
                }
              >
                <SelectTrigger aria-label="Formato">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ROTULO_DO_FORMATO) as FormatoDoAgendamento[]).map(k => (
                    <SelectItem key={k} value={k}>
                      {ROTULO_DO_FORMATO[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="destinatarios">Destinatários (e-mails)</Label>
              <Textarea
                id="destinatarios"
                rows={2}
                placeholder="ana@empresa.com, bruno@empresa.com"
                value={form.recipientsTexto}
                onChange={e => setForm(f => ({ ...f, recipientsTexto: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={criar.isPending}>
              {criar.isPending ? 'Salvando…' : 'Criar agendamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={!!paraRemover}
        onOpenChange={o => !o && setParaRemover(null)}
        title="Remover este agendamento?"
        description="O agendamento deixa de existir; o histórico de execuções fica guardado."
        isDeleting={remover.isPending}
        onConfirm={() => {
          if (!paraRemover) return;
          remover.mutate(paraRemover.id, { onSuccess: () => setParaRemover(null) });
        }}
      />
    </div>
  );
}
