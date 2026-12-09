import { useState } from 'react';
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
import { Skeleton } from '@/components/ui/skeleton';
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
import {
  METRICAS_DE_BENCHMARK,
  validarBenchmark,
} from '@/components/conversational/coaching/coachingConfig';
import {
  useCallMetricBenchmarks,
  useRemoverBenchmark,
  useSalvarBenchmark,
  type BenchmarkDeMetrica,
} from '@/hooks/coaching/useCoachingConfig';

const CAMPOS = ['p25', 'p50', 'p75', 'target_min', 'target_max'] as const;
const ROTULOS: Record<(typeof CAMPOS)[number], string> = {
  p25: 'p25',
  p50: 'p50',
  p75: 'p75',
  target_min: 'Meta mín.',
  target_max: 'Meta máx.',
};

type Rascunho = { id?: string; metric: string } & Record<(typeof CAMPOS)[number], string>;

const vazio = (): Rascunho => ({
  metric: '',
  p25: '',
  p50: '',
  p75: '',
  target_min: '',
  target_max: '',
});

export function BenchmarksPanel() {
  const { data, isLoading, isError, error } = useCallMetricBenchmarks();
  const salvar = useSalvarBenchmark();
  const remover = useRemoverBenchmark();
  const [rascunho, setRascunho] = useState<Rascunho>(vazio());

  const rotulo = (m: string) =>
    METRICAS_DE_BENCHMARK.find(x => x.metric === m)?.label ?? m;

  const editar = (b: BenchmarkDeMetrica) =>
    setRascunho({
      id: b.id,
      metric: b.metric,
      p25: String(b.p25),
      p50: String(b.p50),
      p75: String(b.p75),
      target_min: String(b.target_min),
      target_max: String(b.target_max),
    });

  const gravar = () => {
    if (!rascunho.metric) {
      toast.error('Escolha a métrica.');
      return;
    }
    const numeros = {
      p25: Number(rascunho.p25),
      p50: Number(rascunho.p50),
      p75: Number(rascunho.p75),
      target_min: Number(rascunho.target_min),
      target_max: Number(rascunho.target_max),
    };
    const vazioOuTexto = CAMPOS.some(c => rascunho[c].trim() === '');
    const erro = vazioOuTexto
      ? 'Preencha todos os campos com números.'
      : validarBenchmark(numeros);
    if (erro) {
      toast.error(erro);
      return;
    }
    const duplicada = data?.find(
      d => d.metric === rascunho.metric && d.id !== rascunho.id
    );
    if (duplicada) {
      toast.error('Já existe benchmark para essa métrica; edite o existente.');
      return;
    }
    salvar.mutate(
      { id: rascunho.id, metric: rascunho.metric, ...numeros },
      { onSuccess: () => setRascunho(vazio()) }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Benchmarks das métricas de chamada</CardTitle>
        <CardDescription>
          Percentis da equipe e faixa-meta. A tela da chamada compara o resultado do
          vendedor com estes valores.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 md:grid-cols-7 items-end">
          <div className="md:col-span-2">
            <Select
              value={rascunho.metric}
              onValueChange={v => setRascunho(r => ({ ...r, metric: v }))}
              disabled={!!rascunho.id}
            >
              <SelectTrigger aria-label="Métrica">
                <SelectValue placeholder="Métrica" />
              </SelectTrigger>
              <SelectContent>
                {METRICAS_DE_BENCHMARK.map(m => (
                  <SelectItem key={m.metric} value={m.metric}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {CAMPOS.map(c => (
            <Input
              key={c}
              type="number"
              inputMode="decimal"
              placeholder={ROTULOS[c]}
              aria-label={ROTULOS[c]}
              value={rascunho[c]}
              onChange={e => setRascunho(r => ({ ...r, [c]: e.target.value }))}
            />
          ))}
          <div className="flex gap-2">
            <Button size="sm" onClick={gravar} disabled={salvar.isPending}>
              {rascunho.id ? 'Atualizar' : 'Adicionar'}
            </Button>
            {rascunho.id && (
              <Button size="sm" variant="ghost" onClick={() => setRascunho(vazio())}>
                Cancelar
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-32" />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os benchmarks:{' '}
            {error instanceof Error ? error.message : 'erro desconhecido'}
          </p>
        ) : !data?.length ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum benchmark cadastrado. Adicione o primeiro acima.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Métrica</TableHead>
                {CAMPOS.map(c => (
                  <TableHead key={c} className="text-right">
                    {ROTULOS[c]}
                  </TableHead>
                ))}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(b => (
                <TableRow key={b.id}>
                  <TableCell>{rotulo(b.metric)}</TableCell>
                  {CAMPOS.map(c => (
                    <TableCell key={c} className="text-right tabular-nums">
                      {b[c]}
                    </TableCell>
                  ))}
                  <TableCell className="text-right space-x-1">
                    <Button size="sm" variant="ghost" onClick={() => editar(b)}>
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={remover.isPending}
                      onClick={() => remover.mutate(b.id)}
                    >
                      Remover
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
