import { useState } from 'react';
import { FolderOpen, Save, Trash2 } from 'lucide-react';
import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  useCohortAnalyses,
  useCohortRetention,
  useDeleteCohortAnalysis,
  useSaveCohortAnalysis,
} from '@/hooks/reports/useCohortAnalyses';
import {
  PERIODOS_MAX,
  PERIODOS_MIN,
  PERIODOS_PADRAO,
  ROTULO_DO_PERIODO,
  TIPOS_DE_PERIODO,
  corDaRetencao,
  periodosDaAnalise,
  type AnaliseDeCohort,
  type TipoDePeriodo,
} from '@/lib/reports/coortesDeRetencao';

function ResultadoDaAnalise({ analise }: { analise: AnaliseDeCohort }) {
  const periodos = periodosDaAnalise(analise);
  const { data, isLoading, error, refetch } = useCohortRetention(analise.id, periodos);

  if (isLoading)
    return <Skeleton className="h-40 w-full" data-testid="cohort-carregando" />;
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
      >
        <span>Não foi possível calcular a retenção: {mensagemDeErro(error)}</span>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (!data || data.cohorts.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Sem vendas concluídas na janela de {periodos} meses para montar o cohort.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th className="text-left font-medium">Cohort</th>
            <th className="text-right font-medium">Clientes</th>
            {Array.from({ length: data.maxOffset + 1 }, (_, i) => (
              <th key={i} className="font-medium">
                {ROTULO_DO_PERIODO[analise.period_type as TipoDePeriodo]?.[0] ?? 'P'}
                {i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.cohorts.map(c => (
            <tr key={c.cohort_period}>
              <td className="whitespace-nowrap">{c.cohort_period}</td>
              <td className="text-right">{c.tamanho}</td>
              {c.retencao.map((r, i) => (
                <td
                  key={i}
                  className={`rounded px-2 py-1 text-center ${corDaRetencao(r)}`}
                  title={
                    r === null
                      ? 'Sem dado'
                      : `${r}% dos clientes do cohort compraram no período ${i}`
                  }
                >
                  {r === null ? '—' : `${Math.round(r)}%`}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Análises de cohort salvas (cohort_analyses): criar, abrir (compute_cohort_retention) e excluir. */
export function CohortAnalysesPanel() {
  const { data, isLoading, error, refetch } = useCohortAnalyses();
  const salvar = useSaveCohortAnalysis();
  const excluir = useDeleteCohortAnalysis();
  const [aberta, setAberta] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [periodType, setPeriodType] = useState<TipoDePeriodo>('month');
  const [periods, setPeriods] = useState(PERIODOS_PADRAO);

  const analises = data ?? [];
  const analiseAberta = analises.find(a => a.id === aberta) ?? null;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title">
          <FolderOpen className="h-4 w-4 text-primary" />
          Análises de cohort salvas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="grid gap-3 md:grid-cols-4"
          aria-label="Salvar análise de cohort"
          onSubmit={e => {
            e.preventDefault();
            salvar.mutate(
              { name, description, period_type: periodType, periods },
              {
                onSuccess: id => {
                  setName('');
                  setDescription('');
                  setAberta(id);
                },
              }
            );
          }}
        >
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="cohort-nome">Nome da análise</Label>
            <Input
              id="cohort-nome"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>Período</Label>
            <Select
              value={periodType}
              onValueChange={v => setPeriodType(v as TipoDePeriodo)}
            >
              <SelectTrigger aria-label="Tipo de período">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_DE_PERIODO.map(t => (
                  <SelectItem key={t} value={t}>
                    {ROTULO_DO_PERIODO[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cohort-janela">Janela (meses)</Label>
            <Input
              id="cohort-janela"
              type="number"
              min={PERIODOS_MIN}
              max={PERIODOS_MAX}
              value={periods}
              onChange={e => setPeriods(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1 md:col-span-3">
            <Label htmlFor="cohort-descricao">Descrição (opcional)</Label>
            <Input
              id="cohort-descricao"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>
          <div className="flex items-end justify-end">
            <Button type="submit" disabled={salvar.isPending}>
              <Save className="mr-1 h-4 w-4" />
              {salvar.isPending ? 'Salvando...' : 'Salvar análise'}
            </Button>
          </div>
        </form>

        {isLoading ? (
          <Skeleton className="h-16 w-full" data-testid="analises-carregando" />
        ) : error ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            <span>Não foi possível carregar as análises: {mensagemDeErro(error)}</span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : analises.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma análise salva. Salve uma para reabri-la depois.
          </p>
        ) : (
          <ul className="space-y-2">
            {analises.map(a => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/40 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{a.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {ROTULO_DO_PERIODO[a.period_type as TipoDePeriodo] ?? a.period_type} ·{' '}
                    {periodosDaAnalise(a)} períodos
                    {a.description ? ` · ${a.description}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant={aberta === a.id ? 'default' : 'outline'}
                    onClick={() => setAberta(aberta === a.id ? null : a.id)}
                  >
                    {aberta === a.id ? 'Fechar' : 'Abrir'}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Excluir ${a.name}`}
                    disabled={excluir.isPending}
                    onClick={() => {
                      if (aberta === a.id) setAberta(null);
                      excluir.mutate(a.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {analiseAberta && <ResultadoDaAnalise analise={analiseAberta} />}
        <p className="text-[11px] text-muted-foreground">
          O cohort é sempre a data da primeira venda concluída do cliente; “ativo” no
          período = tem ao menos uma venda concluída nele.
        </p>
      </CardContent>
    </Card>
  );
}
