import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Workflow,
  Plus,
  Play,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Pencil,
} from 'lucide-react';
import {
  useAutomationWorkflows,
  useWorkflowRuns,
  useCreateWorkflow,
  useUpdateWorkflow,
  useDeleteWorkflow,
  useToggleWorkflow,
  useExecuteWorkflow,
  type AutomationWorkflow,
  type TriggerType,
  type ActionType,
  type WorkflowAction,
  type WorkflowCondition,
} from '@/hooks/automation/useAutomationWorkflows';
import { useSalespeopleList } from '@/hooks/sales/useSalespeopleList';
import { useSalesData } from '@/hooks/sales/useSalesData';
import { ESTAGIOS_DE_VENDA } from '@/lib/workflows/nos';
import { PageHeader } from '@/components/shared/PageHeader';

const triggerLabel: Record<TriggerType, string> = {
  deal_created: 'Quando deal criado',
  stage_changed: 'Quando estágio muda',
  activity_logged: 'Quando atividade registrada',
  scheduled: 'Agendado (cron)',
  manual: 'Disparo manual',
  no_activity_days: 'Sem atividade por X dias',
  proposal_opened: 'Proposta Aberta (Gatilho de Intenção)',
  price_clicked: 'Clique em Preço (Gatilho de Intenção)',
};

const actionLabel: Record<ActionType, string> = {
  create_task: 'Criar tarefa',
  send_notification: 'Enviar notificação',
  update_stage: 'Atualizar estágio',
  log_activity: 'Registrar atividade',
  assign_owner: 'Atribuir responsável',
  create_call_now_task: "Tarefa 'Ligar Agora'",
};

// `supabase/functions/execute-workflow/index.ts` só move estágio e reatribui
// responsável quando o disparo manda `sale_id` no trigger_payload.
const ACOES_QUE_EXIGEM_VENDA: ActionType[] = ['update_stage', 'assign_owner'];

// Gatilho de tempo sem parâmetro é regra inexecutável: "Agendado (cron)" não diz
// quando rodar e "Sem atividade por X dias" não diz qual é o X. A coluna
// `automation_workflows.trigger_config` (supabase/schema.sql:542) já existe com
// default '{}' e o hook já a envia nas duas mutations
// (useAutomationWorkflows.ts:95 e :133) — faltava a tela preencher.
// A chave `days` segue o vocabulário já gravado pela outra família de automação
// (src/components/automations/WorkflowBuilder.tsx grava, WorkflowRuleCard.tsx lê).
const PARAMETRO_DO_GATILHO: Partial<
  Record<
    TriggerType,
    { chave: 'cron' | 'days'; rotulo: string; dica: string; padrao: string }
  >
> = {
  scheduled: {
    chave: 'cron',
    rotulo: 'Horário (expressão cron) *',
    dica: 'Cinco campos: minuto hora dia mês dia-da-semana. Ex.: 0 9 * * 1-5 = 09:00 em dias úteis.',
    padrao: '0 9 * * *',
  },
  no_activity_days: {
    chave: 'days',
    rotulo: 'Dias sem atividade *',
    dica: 'Quantos dias sem atividade a venda precisa acumular para o gatilho valer.',
    padrao: '7',
  },
};

// Aceita `*`, `5`, `1-5`, `1,3,5` e passo (`*/15`, `1-5/2`) em cada um dos 5 campos.
const CAMPO_CRON = /^(\*|\d+(-\d+)?(,\d+(-\d+)?)*)(\/\d+)?$/;

/**
 * Valor que o campo mostra ao abrir o diálogo. Regra já gravada sem parâmetro
 * (as que existem hoje, porque a tela nunca gravou) cai no padrão visível em vez
 * de abrir vazia ou quebrar.
 */
const valorDoParametroDoGatilho = (
  tipo: TriggerType,
  config: Record<string, unknown> | null | undefined
): string => {
  const meta = PARAMETRO_DO_GATILHO[tipo];
  if (!meta) return '';
  const bruto = config?.[meta.chave];
  if (bruto === undefined || bruto === null || bruto === '') return meta.padrao;
  return String(bruto);
};

/** Mensagem de erro do parâmetro, ou `null` quando está válido. */
const erroDoParametroDoGatilho = (tipo: TriggerType, valor: string): string | null => {
  const meta = PARAMETRO_DO_GATILHO[tipo];
  if (!meta) return null;
  const texto = valor.trim();
  if (!texto) return 'Informe o parâmetro do gatilho.';
  if (meta.chave === 'days') {
    if (!/^\d+$/.test(texto) || Number(texto) < 1) {
      return 'Dias sem atividade: informe um número inteiro maior que zero.';
    }
    return null;
  }
  const campos = texto.split(/\s+/);
  if (campos.length !== 5 || !campos.every(c => CAMPO_CRON.test(c))) {
    return 'Expressão cron inválida: use cinco campos, como "0 9 * * 1-5".';
  }
  return null;
};

/**
 * `trigger_config` que vai para o banco. Preserva as outras chaves já gravadas:
 * gatilho sem parâmetro na tela não tem o seu config zerado.
 */
const configDoGatilho = (
  tipo: TriggerType,
  valor: string,
  configAtual: Record<string, unknown>
): Record<string, unknown> => {
  const meta = PARAMETRO_DO_GATILHO[tipo];
  if (!meta) return configAtual;
  return {
    ...configAtual,
    [meta.chave]: meta.chave === 'days' ? Number(valor.trim()) : valor.trim(),
  };
};

const statusIcon = (s: string) => {
  if (s === 'success') return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (s === 'failed') return <XCircle className="h-4 w-4 text-destructive" />;
  if (s === 'partial') return <Clock className="h-4 w-4 text-warning" />;
  return <Clock className="h-4 w-4 text-muted-foreground" />;
};

export default function AutomationBuilder() {
  const { data: workflows, isLoading } = useAutomationWorkflows();
  const [selected, setSelected] = useState<AutomationWorkflow | null>(null);
  const { data: runs } = useWorkflowRuns(selected?.id ?? null);
  const createWf = useCreateWorkflow();
  const updateWf = useUpdateWorkflow();
  const deleteWf = useDeleteWorkflow();
  const toggleWf = useToggleWorkflow();
  const executeWf = useExecuteWorkflow();

  const [newOpen, setNewOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AutomationWorkflow | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    trigger_type: 'manual' as TriggerType,
    trigger_config: {} as Record<string, unknown>,
    actions: [] as WorkflowAction[],
    conditions: [] as WorkflowCondition[],
  });
  // Valor digitado do parâmetro do gatilho; vira `trigger_config` ao salvar.
  const [paramDoGatilho, setParamDoGatilho] = useState('');
  const [actionType, setActionType] = useState<ActionType>('create_task');
  const [actionTitle, setActionTitle] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionSalespersonId, setActionSalespersonId] = useState('');
  const [actionStage, setActionStage] = useState('');
  const [execSaleId, setExecSaleId] = useState('');

  const salespeople = useSalespeopleList();
  const sales = useSalesData();

  // Cada tipo de ação grava params diferentes: `send_notification` precisa de
  // mensagem, `assign_owner` do salespeople.id de destino e `update_stage` do
  // estágio. Sem isso o executor recebe params só com `title` e falha.
  const paramsDaAcao = (): Record<string, unknown> | null => {
    if (actionType === 'assign_owner') {
      if (!actionSalespersonId) return null;
      const vendedor = salespeople.data?.find(s => s.id === actionSalespersonId);
      return {
        salesperson_id: actionSalespersonId,
        title: `Responsável: ${vendedor?.name ?? actionSalespersonId}`,
      };
    }
    if (actionType === 'update_stage') {
      if (!actionStage) return null;
      return { stage: actionStage, title: `Mover para ${actionStage}` };
    }
    if (!actionTitle.trim()) return null;
    if (actionType === 'send_notification') {
      if (!actionMessage.trim()) return null;
      return { title: actionTitle, message: actionMessage };
    }
    return { title: actionTitle, description: 'Gerado por automação' };
  };

  const podeAdicionarAcao = paramsDaAcao() !== null;

  const addAction = () => {
    const params = paramsDaAcao();
    if (!params) return;
    setForm({
      ...form,
      actions: [...form.actions, { type: actionType, params }],
    });
    setActionTitle('');
    setActionMessage('');
    setActionSalespersonId('');
    setActionStage('');
  };

  const removeAction = (idx: number) => {
    setForm({ ...form, actions: form.actions.filter((_, i) => i !== idx) });
  };

  const limparCamposDaAcao = () => {
    setActionTitle('');
    setActionMessage('');
    setActionSalespersonId('');
    setActionStage('');
  };

  const resetForm = () => {
    setEditingId(null);
    limparCamposDaAcao();
    setParamDoGatilho('');
    setForm({
      name: '',
      description: '',
      trigger_type: 'manual',
      trigger_config: {},
      actions: [],
      conditions: [],
    });
  };

  const openEdit = (w: AutomationWorkflow) => {
    setEditingId(w.id);
    limparCamposDaAcao();
    const config = w.trigger_config ?? {};
    setParamDoGatilho(valorDoParametroDoGatilho(w.trigger_type, config));
    setForm({
      name: w.name,
      description: w.description ?? '',
      trigger_type: w.trigger_type,
      trigger_config: config,
      actions: w.actions,
      conditions: w.conditions,
    });
    setNewOpen(true);
  };

  const metaDoGatilho = PARAMETRO_DO_GATILHO[form.trigger_type];
  const erroDoGatilho = erroDoParametroDoGatilho(form.trigger_type, paramDoGatilho);

  const handleUpdate = () => {
    if (!editingId || erroDoGatilho) return;
    updateWf.mutate(
      {
        id: editingId,
        name: form.name,
        description: form.description || null,
        trigger_type: form.trigger_type,
        trigger_config: configDoGatilho(
          form.trigger_type,
          paramDoGatilho,
          form.trigger_config
        ),
        actions: form.actions,
        conditions: form.conditions,
      },
      {
        onSuccess: updated => {
          if (updated && selected?.id === updated.id) setSelected(updated);
          setNewOpen(false);
          resetForm();
        },
      }
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    deleteWf.mutate(id, {
      onSuccess: () => {
        if (selected?.id === id) setSelected(null);
        setDeleteTarget(null);
      },
    });
  };

  const isSaving = createWf.isPending || updateWf.isPending;

  // Workflow com "Atualizar estágio" ou "Atribuir responsável" não pode ser
  // disparado sem venda: o executor devolveria falha de sale_id ausente.
  const exigeVenda = (selected?.actions ?? []).some(a =>
    ACOES_QUE_EXIGEM_VENDA.includes(a.type)
  );

  const handleCreate = () => {
    if (erroDoGatilho) return;
    createWf.mutate(
      {
        name: form.name,
        description: form.description || null,
        trigger_type: form.trigger_type,
        trigger_config: configDoGatilho(
          form.trigger_type,
          paramDoGatilho,
          form.trigger_config
        ),
        actions: form.actions,
        conditions: form.conditions,
      },
      {
        onSuccess: () => {
          setNewOpen(false);
          resetForm();
        },
      }
    );
  };

  return (
    <>
      <Helmet>
        <title>Workflow Builder | Promo Champions</title>
        <meta
          name="description"
          content="Construa automações no-code entre módulos: gatilhos, condições e ações."
        />
      </Helmet>

      <div className="container mx-auto p-6 space-y-6">
        <PageHeader
          titleClassName="flex items-center gap-2"
          title={
            <>
              <Workflow className="h-7 w-7 text-primary" />
              Automation Builder
            </>
          }
          subtitle="Crie automações no-code conectando gatilhos, condições e ações."
          actions={
            <Dialog
              open={newOpen}
              onOpenChange={open => {
                setNewOpen(open);
                if (!open) resetForm();
              }}
            >
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Workflow
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingId ? 'Editar Workflow' : 'Criar Workflow'}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Nome *</Label>
                    <Input
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      rows={2}
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Gatilho</Label>
                    <Select
                      value={form.trigger_type}
                      onValueChange={v => {
                        const tipo = v as TriggerType;
                        setForm({ ...form, trigger_type: tipo });
                        setParamDoGatilho(
                          valorDoParametroDoGatilho(tipo, form.trigger_config)
                        );
                      }}
                    >
                      <SelectTrigger aria-label="Gatilho">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(triggerLabel) as TriggerType[]).map(t => (
                          <SelectItem key={t} value={t}>
                            {triggerLabel[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {metaDoGatilho && (
                    <div>
                      <Label htmlFor="parametro-do-gatilho">{metaDoGatilho.rotulo}</Label>
                      <Input
                        id="parametro-do-gatilho"
                        inputMode={metaDoGatilho.chave === 'days' ? 'numeric' : 'text'}
                        value={paramDoGatilho}
                        onChange={e => setParamDoGatilho(e.target.value)}
                        aria-invalid={!!erroDoGatilho}
                        aria-describedby="parametro-do-gatilho-ajuda"
                      />
                      <p
                        id="parametro-do-gatilho-ajuda"
                        className={`text-xs mt-1 ${erroDoGatilho ? 'text-destructive' : 'text-muted-foreground'}`}
                      >
                        {erroDoGatilho ?? metaDoGatilho.dica}
                      </p>
                    </div>
                  )}

                  <div className="border rounded-lg p-3 space-y-3">
                    <Label className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Ações
                    </Label>
                    <div className="grid grid-cols-[1fr_2fr_auto] gap-2">
                      <Select
                        value={actionType}
                        onValueChange={v => setActionType(v as ActionType)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(actionLabel) as ActionType[]).map(a => (
                            <SelectItem key={a} value={a}>
                              {actionLabel[a]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {actionType === 'assign_owner' ? (
                        <Select
                          value={actionSalespersonId}
                          onValueChange={setActionSalespersonId}
                          disabled={
                            salespeople.isLoading ||
                            !!salespeople.error ||
                            (salespeople.data?.length ?? 0) === 0
                          }
                        >
                          <SelectTrigger aria-label="Vendedor de destino">
                            <SelectValue
                              placeholder={
                                salespeople.isLoading
                                  ? 'Carregando vendedores…'
                                  : salespeople.error
                                    ? 'Erro ao carregar vendedores'
                                    : (salespeople.data?.length ?? 0) === 0
                                      ? 'Nenhum vendedor ativo'
                                      : 'Novo responsável'
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {salespeople.data?.map(s => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : actionType === 'update_stage' ? (
                        <Select value={actionStage} onValueChange={setActionStage}>
                          <SelectTrigger aria-label="Estágio de destino">
                            <SelectValue placeholder="Estágio de destino" />
                          </SelectTrigger>
                          <SelectContent>
                            {ESTAGIOS_DE_VENDA.map(e => (
                              <SelectItem key={e} value={e}>
                                {e}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          placeholder={
                            actionType === 'send_notification'
                              ? 'Título da notificação'
                              : 'Título / parâmetro'
                          }
                          value={actionTitle}
                          onChange={e => setActionTitle(e.target.value)}
                        />
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addAction}
                        disabled={!podeAdicionarAcao}
                      >
                        Add
                      </Button>
                    </div>
                    {actionType === 'send_notification' && (
                      <div>
                        <Label htmlFor="mensagem-da-notificacao">
                          Mensagem da notificação *
                        </Label>
                        <Textarea
                          id="mensagem-da-notificacao"
                          rows={2}
                          placeholder="O que o vendedor vai ler na notificação"
                          value={actionMessage}
                          onChange={e => setActionMessage(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      {form.actions.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          Nenhuma ação adicionada.
                        </p>
                      )}
                      {form.actions.map((a, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-muted/50 rounded p-2 text-sm"
                        >
                          <span>
                            <Badge variant="outline" className="mr-2">
                              {actionLabel[a.type]}
                            </Badge>
                            {String(a.params.title)}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Remover ação"
                            onClick={() => removeAction(i)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={editingId ? handleUpdate : handleCreate}
                    disabled={
                      !form.name ||
                      form.actions.length === 0 ||
                      isSaving ||
                      !!erroDoGatilho
                    }
                  >
                    {editingId
                      ? updateWf.isPending
                        ? 'Salvando…'
                        : 'Salvar alterações'
                      : 'Criar Workflow'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Workflows ({workflows?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
              {isLoading && (
                <p className="text-sm text-muted-foreground">Carregando...</p>
              )}
              {!isLoading && (!workflows || workflows.length === 0) && (
                <p className="text-sm text-muted-foreground">
                  Nenhum workflow criado ainda.
                </p>
              )}
              {workflows?.map(w => (
                <div
                  key={w.id}
                  className={`p-3 rounded-lg border transition-colors ${selected?.id === w.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}
                >
                  <button
                    onClick={() => {
                      setSelected(w);
                      setExecSaleId('');
                    }}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{w.name}</span>
                      <Switch
                        checked={w.is_active}
                        onCheckedChange={checked =>
                          toggleWf.mutate({ id: w.id, active: checked })
                        }
                        onClick={e => e.stopPropagation()}
                      />
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <Badge variant="outline">{triggerLabel[w.trigger_type]}</Badge>
                      <span>· {w.run_count} runs</span>
                    </div>
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            {!selected ? (
              <CardContent className="p-12 text-center text-muted-foreground">
                Selecione um workflow para ver detalhes e histórico de execuções.
              </CardContent>
            ) : (
              <>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{selected.name}</CardTitle>
                      {selected.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {selected.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {selected.trigger_type === 'manual' && (
                        <>
                          {/* Sem `sale_id` no trigger_payload o executor não
                              tem venda para mover de estágio nem reatribuir —
                              era por isso que "Executar" não fazia nada. */}
                          <Select
                            value={execSaleId}
                            onValueChange={setExecSaleId}
                            disabled={
                              sales.isLoading ||
                              !!sales.error ||
                              (sales.data?.length ?? 0) === 0
                            }
                          >
                            <SelectTrigger
                              className="w-[220px]"
                              aria-label="Venda do disparo manual"
                            >
                              <SelectValue
                                placeholder={
                                  sales.isLoading
                                    ? 'Carregando vendas…'
                                    : sales.error
                                      ? 'Erro ao carregar vendas'
                                      : (sales.data?.length ?? 0) === 0
                                        ? 'Nenhuma venda disponível'
                                        : exigeVenda
                                          ? 'Escolha a venda *'
                                          : 'Venda (opcional)'
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {sales.data?.map(s => (
                                <SelectItem key={s.fullId} value={s.fullId}>
                                  {s.id} · {s.cliente || s.produto}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            onClick={() =>
                              executeWf.mutate({
                                workflowId: selected.id,
                                payload: execSaleId ? { sale_id: execSaleId } : {},
                              })
                            }
                            disabled={executeWf.isPending || (exigeVenda && !execSaleId)}
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Executar
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(selected)}
                      >
                        <Pencil className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(selected)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Excluir
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selected.trigger_type !== 'manual' && (
                    <p className="text-xs text-warning border border-warning/40 rounded p-2">
                      Este gatilho ainda não dispara sozinho: hoje só o disparo manual
                      chama o executor. Use &quot;Disparo manual&quot; para rodar as ações
                      agora.
                    </p>
                  )}
                  <div>
                    <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Ações ({selected.actions.length})
                    </h3>
                    <div className="space-y-1">
                      {selected.actions.map((a, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 p-2 rounded bg-muted/50 text-sm"
                        >
                          <Badge variant="outline">{actionLabel[a.type]}</Badge>
                          <span className="text-muted-foreground">
                            {String(a.params.title ?? '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-sm mb-2">Últimas Execuções</h3>
                    <div className="space-y-1 max-h-[300px] overflow-y-auto">
                      {(!runs || runs.length === 0) && (
                        <p className="text-xs text-muted-foreground">
                          Nenhuma execução ainda.
                        </p>
                      )}
                      {runs?.map(r => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-2 rounded border text-sm"
                        >
                          <div className="flex items-center gap-2">
                            {statusIcon(r.status)}
                            <span className="text-xs">
                              {new Date(r.started_at).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{r.duration_ms ?? 0}ms</span>
                            <Badge
                              variant={
                                r.status === 'success'
                                  ? 'default'
                                  : r.status === 'failed'
                                    ? 'destructive'
                                    : 'secondary'
                              }
                            >
                              {r.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={open => !open && !deleteWf.isPending && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir workflow?</AlertDialogTitle>
            <AlertDialogDescription>
              O workflow <strong>{deleteTarget?.name}</strong> e todo o seu histórico de
              execuções serão removidos permanentemente. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteWf.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleteWf.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteWf.isPending ? 'Excluindo…' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
