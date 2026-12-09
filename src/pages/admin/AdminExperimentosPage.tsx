/**
 * AdminExperimentosPage — /admin/experimentos
 *
 * Framework de experimentos: experiments + experiment_variants (com peso) + experiment_assignments.
 *  - Criação com 2+ variantes e pesos; o experimento nasce inativo.
 *  - Atribuição determinística por usuário (src/lib/experiments/atribuicao.ts), consumida pelo hook
 *    useVarianteDoExperimento; aqui há um simulador e o relatório de distribuição real × esperada.
 *  - ab_tests (legado, só id/created_at) aparece em modo leitura, no rodapé.
 *
 * Escrita só admin/gestor (RLS "Admins and managers can manage experiments").
 */
import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FlaskConical, Plus, Trash2 } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  paraVariantes,
  useAlternarExperimento,
  useCriarExperimento,
  useDistribuicaoDoExperimento,
  useExcluirExperimento,
  useExperimentos,
  useTestesLegados,
  type ExperimentoRow,
} from '@/hooks/experiments/useExperiments';
import { escolherVariante } from '@/lib/experiments/atribuicao';

interface VarianteForm {
  name: string;
  weight: string;
}

const FORM_VAZIO = {
  name: '',
  description: '',
  variants: [
    { name: 'Controle', weight: '50' },
    { name: 'Variante B', weight: '50' },
  ] as VarianteForm[],
};

function NovoExperimentoDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const criar = useCriarExperimento();
  const [form, setForm] = useState(FORM_VAZIO);

  const variantes = form.variants.map(v => ({
    name: v.name.trim(),
    weight: Number(v.weight),
  }));
  const valido =
    form.name.trim().length > 0 &&
    variantes.length >= 2 &&
    variantes.every(
      v => v.name.length > 0 && Number.isInteger(v.weight) && v.weight >= 0
    ) &&
    variantes.some(v => v.weight > 0);

  const atualizar = (i: number, parte: Partial<VarianteForm>) =>
    setForm(f => ({
      ...f,
      variants: f.variants.map((v, idx) => (idx === i ? { ...v, ...parte } : v)),
    }));

  const confirmar = () => {
    if (!valido) return;
    criar.mutate(
      {
        name: form.name.trim(),
        description: form.description.trim(),
        variants: variantes,
      },
      {
        onSuccess: () => {
          setForm(FORM_VAZIO);
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo experimento</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="exp-nome">Nome</Label>
            <Input
              id="exp-nome"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Novo painel inicial"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="exp-desc">Descrição</Label>
            <Input
              id="exp-desc"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Hipótese ou o que está sendo testado"
            />
          </div>
          <div className="space-y-2">
            <Label>Variantes e pesos</Label>
            {form.variants.map((v, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Input
                  aria-label={`Nome da variante ${i + 1}`}
                  value={v.name}
                  onChange={e => atualizar(i, { name: e.target.value })}
                />
                <Input
                  aria-label={`Peso da variante ${i + 1}`}
                  className="w-24"
                  type="number"
                  min={0}
                  step={1}
                  value={v.weight}
                  onChange={e => atualizar(i, { weight: e.target.value })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover variante ${i + 1}`}
                  disabled={form.variants.length <= 2}
                  onClick={() =>
                    setForm(f => ({
                      ...f,
                      variants: f.variants.filter((_, idx) => idx !== i),
                    }))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setForm(f => ({
                  ...f,
                  variants: [
                    ...f.variants,
                    { name: `Variante ${f.variants.length + 1}`, weight: '1' },
                  ],
                }))
              }
            >
              <Plus className="h-4 w-4 mr-1" /> Adicionar variante
            </Button>
            <p className="text-xs text-muted-foreground">
              Pesos são proporções inteiras (50/50, 70/30...). Peso 0 deixa a variante
              fora do sorteio.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={!valido || criar.isPending}>
            {criar.isPending ? 'Criando...' : 'Criar experimento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RelatorioDoExperimento({ experimento }: { experimento: ExperimentoRow }) {
  const dist = useDistribuicaoDoExperimento(experimento);
  const [usuario, setUsuario] = useState('');

  const simulada = useMemo(
    () =>
      usuario.trim()
        ? escolherVariante(
            experimento.id,
            usuario.trim(),
            paraVariantes(experimento.experiment_variants)
          )
        : null,
    [usuario, experimento]
  );

  if (dist.isLoading) return <Skeleton className="h-24 w-full" />;
  if (dist.isError) {
    return (
      <div role="alert" className="space-y-2">
        <p className="text-sm text-destructive">
          Não foi possível carregar a distribuição.
        </p>
        <Button variant="outline" size="sm" onClick={() => dist.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  const rel = dist.data;
  return (
    <div className="space-y-3">
      {!rel || rel.totalAtribuidos === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum usuário atribuído ainda. As atribuições nascem quando alguém abre uma
          tela que usa o experimento.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Variante</TableHead>
              <TableHead className="text-right">Peso</TableHead>
              <TableHead className="text-right">Esperado</TableHead>
              <TableHead className="text-right">Atribuídos</TableHead>
              <TableHead className="text-right">Real</TableHead>
              <TableHead className="text-right">Desvio</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rel.linhas.map(l => (
              <TableRow key={l.varianteId}>
                <TableCell className="font-medium">{l.nome}</TableCell>
                <TableCell className="text-right tabular-nums">{l.peso}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {l.esperadoPct}%
                </TableCell>
                <TableCell className="text-right tabular-nums">{l.atribuidos}</TableCell>
                <TableCell className="text-right tabular-nums">{l.realPct}%</TableCell>
                <TableCell className="text-right tabular-nums">
                  {l.desvioPp > 0 ? '+' : ''}
                  {l.desvioPp} pp
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <div className="flex items-center gap-2">
        <Label htmlFor={`sim-${experimento.id}`} className="shrink-0 text-xs">
          Simular usuário
        </Label>
        <Input
          id={`sim-${experimento.id}`}
          className="h-8"
          placeholder="ID do usuário (uuid)"
          value={usuario}
          onChange={e => setUsuario(e.target.value)}
        />
        {usuario.trim() && (
          <Badge variant="outline" className="shrink-0">
            {simulada ? simulada.nome : 'sem variante'}
          </Badge>
        )}
      </div>
    </div>
  );
}

export default function AdminExperimentosPage() {
  const experimentos = useExperimentos();
  const alternar = useAlternarExperimento();
  const excluir = useExcluirExperimento();
  const legados = useTestesLegados();
  const [novoAberto, setNovoAberto] = useState(false);
  const [selecionadoId, setSelecionadoId] = useState<string>('');

  const lista = experimentos.data ?? [];
  const selecionado = lista.find(e => e.id === selecionadoId) ?? lista[0];

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <Helmet>
        <title>Experimentos | Promo Champions</title>
      </Helmet>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FlaskConical className="h-6 w-6 text-primary" /> Experimentos
          </h1>
          <p className="text-sm text-muted-foreground">
            Variantes com peso, atribuição estável por usuário e relatório de
            distribuição.
          </p>
        </div>
        <Button onClick={() => setNovoAberto(true)}>
          <Plus className="h-4 w-4 mr-1" /> Novo experimento
        </Button>
      </div>

      {experimentos.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : experimentos.isError ? (
        <div role="alert" className="text-center py-8 space-y-2">
          <p className="text-sm text-destructive">
            Não foi possível carregar os experimentos.
          </p>
          <Button variant="outline" size="sm" onClick={() => experimentos.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : lista.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Nenhum experimento criado. Crie o primeiro para começar a distribuir
            variantes.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {lista.map(e => (
              <Card key={e.id}>
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base">{e.name}</CardTitle>
                    {e.description && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {e.description}
                      </p>
                    )}
                    <p className="text-[10px] font-mono text-muted-foreground mt-1">
                      {e.id}
                    </p>
                  </div>
                  <Badge variant={e.is_active ? 'default' : 'secondary'}>
                    {e.is_active ? 'Ativo' : 'Inativo'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {e.experiment_variants.map(v => (
                      <Badge key={v.id} variant="outline">
                        {v.name} · peso {v.weight}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={e.is_active ? 'outline' : 'default'}
                      disabled={alternar.isPending}
                      onClick={() => alternar.mutate({ id: e.id, ativo: !e.is_active })}
                    >
                      {e.is_active ? 'Encerrar' : 'Ativar'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Excluir ${e.name}`}
                      disabled={excluir.isPending}
                      onClick={() => excluir.mutate(e.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {selecionado && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">Distribuição das atribuições</CardTitle>
                <Select value={selecionado.id} onValueChange={setSelecionadoId}>
                  <SelectTrigger className="w-64" aria-label="Experimento do relatório">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {lista.map(e => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardHeader>
              <CardContent>
                <RelatorioDoExperimento experimento={selecionado} />
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Testes legados (ab_tests)</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p className="text-xs text-muted-foreground">
            Tabela antiga que guarda só identificador e data, sem nome, variantes ou
            resultado. Fica em leitura; testes A/B de cadência vivem em cadence_ab_tests e
            os novos, aqui acima.
          </p>
          {legados.isLoading ? (
            <Skeleton className="h-8 w-full" />
          ) : legados.isError ? (
            <p role="alert" className="text-destructive">
              Não foi possível carregar os testes legados.
            </p>
          ) : (legados.data ?? []).length === 0 ? (
            <p className="text-muted-foreground">Nenhum registro legado.</p>
          ) : (
            <ul className="space-y-1">
              {(legados.data ?? []).map(t => (
                <li key={t.id} className="font-mono text-xs">
                  {t.id} ·{' '}
                  {t.created_at
                    ? new Date(t.created_at).toLocaleDateString('pt-BR')
                    : '—'}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <NovoExperimentoDialog open={novoAberto} onClose={() => setNovoAberto(false)} />
    </div>
  );
}
