/**
 * Cadastro de orçamento por origem de lead, embutido em /fonte-leads.
 *
 * É o produtor que faltava para `lead_source_configs`: a tabela era lida pela própria
 * tela (useLeadSourceAnalysis.ts:80) e nunca tinha linha, então o ROI e o custo por
 * lead de cada origem saíam `undefined`. Aqui o gestor digita o orçamento mensal e o
 * custo-alvo por lead; a mesma tabela volta como ROI e CPL realizados na coluna ao
 * lado, calculados pelo hook que já existia (useLeadSourceAnalysis.ts:136-139).
 *
 * Escrita é de admin/gestor (policies da migration 20270218000000) — o mesmo papel que
 * o guarda da rota /fonte-leads já exige.
 */
import { useMemo, useState } from 'react';
import { Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EstadoDaConsulta } from '@/components/deal-workspace/EstadoDaConsulta';
import {
  sourceLabels,
  useLeadSourceAnalysis,
  type LeadSource,
} from '@/hooks/useLeadSourceAnalysis';
import {
  useExcluirLeadSourceConfig,
  useLeadSourceConfigs,
  useSalvarLeadSourceConfig,
  type LeadSourceConfigRow,
} from '@/hooks/useLeadSourceConfigs';
import { formatBRL } from '@/lib/money';

/** Meses considerados pela análise da tela — o mesmo recorte de useLeadSourceAnalysis. */
const MESES_DA_ANALISE = 3;

const ORIGENS = Object.keys(sourceLabels) as LeadSource[];

interface FormOrcamento {
  id?: string;
  source_name: LeadSource;
  /** Texto cru do input: só vira número no envio. */
  monthly_budget: string;
  target_cpl: string;
  is_active: boolean;
}

const FORM_VAZIO: FormOrcamento = {
  source_name: 'inbound',
  monthly_budget: '',
  target_cpl: '',
  is_active: true,
};

/** Número do input; vazio ou inválido vira 0 (a coluna é NOT NULL com default 0). */
function paraNumero(texto: string): number {
  const n = Number(texto.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function DialogoDeOrcamento({
  aberto,
  onOpenChange,
  inicial,
  origensIndisponiveis,
}: {
  aberto: boolean;
  onOpenChange: (v: boolean) => void;
  inicial: FormOrcamento;
  /** Origens que já têm linha: `source_name` é UNIQUE, cadastrar de novo daria erro. */
  origensIndisponiveis: readonly LeadSource[];
}) {
  const [form, setForm] = useState<FormOrcamento>(inicial);
  const salvar = useSalvarLeadSourceConfig();
  const editando = Boolean(inicial.id);

  // Reabrir o diálogo em outra linha precisa recarregar o formulário.
  const [ultimoInicial, setUltimoInicial] = useState(inicial);
  if (ultimoInicial !== inicial) {
    setUltimoInicial(inicial);
    setForm(inicial);
  }

  const origensDisponiveis = editando
    ? [form.source_name]
    : ORIGENS.filter(o => !origensIndisponiveis.includes(o));

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editando ? 'Editar orçamento da origem' : 'Novo orçamento de origem'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orcamento-origem">Origem do lead</Label>
            <Select
              value={form.source_name}
              disabled={editando}
              onValueChange={v => setForm(f => ({ ...f, source_name: v as LeadSource }))}
            >
              <SelectTrigger id="orcamento-origem">
                <SelectValue placeholder="Origem" />
              </SelectTrigger>
              <SelectContent>
                {origensDisponiveis.map(origem => (
                  <SelectItem key={origem} value={origem}>
                    {sourceLabels[origem]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="orcamento-mensal">Orçamento mensal (R$)</Label>
            <Input
              id="orcamento-mensal"
              type="number"
              min="0"
              step="100"
              placeholder="Ex.: 5000"
              value={form.monthly_budget}
              onChange={e => setForm(f => ({ ...f, monthly_budget: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="orcamento-cpl">Custo-alvo por lead (R$)</Label>
            <Input
              id="orcamento-cpl"
              type="number"
              min="0"
              step="10"
              placeholder="Ex.: 120"
              value={form.target_cpl}
              onChange={e => setForm(f => ({ ...f, target_cpl: e.target.value }))}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <Label htmlFor="orcamento-ativa" className="cursor-pointer">
              Origem ativa
            </Label>
            <Switch
              id="orcamento-ativa"
              checked={form.is_active}
              onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={salvar.isPending || origensDisponiveis.length === 0}
            onClick={() =>
              salvar.mutate(
                {
                  id: form.id,
                  source_name: form.source_name,
                  monthly_budget: paraNumero(form.monthly_budget),
                  target_cpl: paraNumero(form.target_cpl),
                  is_active: form.is_active,
                },
                { onSuccess: () => onOpenChange(false) }
              )
            }
          >
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LinhaDeOrcamento({
  config,
  cplRealizado,
  roi,
  onEditar,
}: {
  config: LeadSourceConfigRow;
  cplRealizado?: number;
  roi?: number;
  onEditar: () => void;
}) {
  const excluir = useExcluirLeadSourceConfig();
  const origem = config.source_name as LeadSource;
  const rotulo = sourceLabels[origem] ?? config.source_name;
  const alvo = Number(config.target_cpl ?? 0);
  // Acima do custo-alvo = o lead está saindo mais caro do que o planejado.
  const acimaDoAlvo = alvo > 0 && cplRealizado !== undefined && cplRealizado > alvo;

  return (
    <TableRow>
      <TableCell className="font-medium whitespace-nowrap">
        {rotulo}
        {config.is_active === false && (
          <Badge variant="outline" className="ml-2 text-[10px]">
            Inativa
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {formatBRL(config.monthly_budget)}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {alvo > 0 ? formatBRL(alvo) : '—'}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {cplRealizado === undefined ? (
          '—'
        ) : (
          <span className={acimaDoAlvo ? 'text-destructive font-medium' : undefined}>
            {formatBRL(cplRealizado)}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {roi === undefined ? '—' : `${roi.toFixed(2)}x`}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Editar orçamento de ${rotulo}`}
          onClick={onEditar}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remover orçamento de ${rotulo}`}
          disabled={excluir.isPending}
          onClick={() => excluir.mutate(config.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function LeadSourceBudgetManager() {
  const configs = useLeadSourceConfigs();
  const analise = useLeadSourceAnalysis(MESES_DA_ANALISE);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [formInicial, setFormInicial] = useState<FormOrcamento>(FORM_VAZIO);

  const linhas = useMemo(() => configs.data ?? [], [configs.data]);
  const origensCadastradas = useMemo(
    () => linhas.map(l => l.source_name as LeadSource),
    [linhas]
  );
  /** Métricas por origem, para casar orçamento digitado com ROI/CPL realizados. */
  const metricasPorOrigem = useMemo(
    () => new Map((analise.data?.sources ?? []).map(s => [s.source, s])),
    [analise.data]
  );

  const origensLivres = ORIGENS.filter(o => !origensCadastradas.includes(o));
  const investimentoTotal = analise.data?.totalInvestment ?? 0;

  function abrirNovo() {
    const primeiraLivre = origensLivres[0];
    if (!primeiraLivre) return;
    setFormInicial({ ...FORM_VAZIO, source_name: primeiraLivre });
    setDialogoAberto(true);
  }

  function abrirEdicao(config: LeadSourceConfigRow) {
    setFormInicial({
      id: config.id,
      source_name: config.source_name as LeadSource,
      monthly_budget: String(config.monthly_budget ?? ''),
      target_cpl: String(config.target_cpl ?? ''),
      is_active: config.is_active !== false,
    });
    setDialogoAberto(true);
  }

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <PiggyBank className="h-4 w-4 text-primary" />
            Orçamento por origem
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Sem orçamento cadastrado não há como calcular ROI nem custo por lead. Total
            investido nos últimos {MESES_DA_ANALISE} meses:{' '}
            <strong>{formatBRL(investimentoTotal)}</strong>
          </p>
        </div>
        <Button
          size="sm"
          onClick={abrirNovo}
          disabled={origensLivres.length === 0 || configs.isLoading}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nova origem
        </Button>
      </CardHeader>
      <CardContent>
        <EstadoDaConsulta
          isLoading={configs.isLoading}
          error={configs.error}
          isEmpty={linhas.length === 0}
          textoVazio="Nenhuma origem com orçamento cadastrado. Cadastre uma para que o ROI e o custo por lead desta tela deixem de aparecer vazios."
          onRetry={() => void configs.refetch()}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Origem</TableHead>
                <TableHead className="text-right">Orçamento mensal</TableHead>
                <TableHead className="text-right">Custo-alvo/lead</TableHead>
                <TableHead className="text-right">CPL realizado</TableHead>
                <TableHead className="text-right">ROI</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map(config => {
                const metrica = metricasPorOrigem.get(config.source_name as LeadSource);
                return (
                  <LinhaDeOrcamento
                    key={config.id}
                    config={config}
                    cplRealizado={metrica?.costPerLead}
                    roi={metrica?.roi}
                    onEditar={() => abrirEdicao(config)}
                  />
                );
              })}
            </TableBody>
          </Table>
        </EstadoDaConsulta>
      </CardContent>
      <DialogoDeOrcamento
        aberto={dialogoAberto}
        onOpenChange={setDialogoAberto}
        inicial={formInicial}
        origensIndisponiveis={origensCadastradas}
      />
    </Card>
  );
}
