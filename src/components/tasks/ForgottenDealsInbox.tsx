import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  ListPlus,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCreateStagnantTasks,
  useMarkDealsReviewed,
  useStagnantDeals,
  type StagnantDeal,
} from '@/hooks/useStagnantTasks';

const fmtBRL = (v: number | null) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number(v ?? 0)
  );

const STATUS_LABEL: Record<string, string> = {
  lead: 'Lead',
  pending: 'Pendente',
  open: 'Aberto',
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
};

/**
 * F2403 — inbox "Deals Esquecidos".
 *
 * Ate agora o unico caminho era o botao "Gerar Tarefas de Follow-up", que
 * criava tarefas em lote sem mostrar QUAIS deals estavam esquecidos. Aqui o
 * gestor ve a lista (dias parado, valor, se ja tem tarefa), filtra por
 * busca/limite e age em lote: marcar como revisado ou gerar tarefa so dos
 * selecionados.
 */
export function ForgottenDealsInbox() {
  const [dias, setDias] = useState<number | undefined>(undefined);
  const { data, isLoading, isError, error, refetch, isFetching } = useStagnantDeals(dias);
  const criarTarefas = useCreateStagnantTasks();
  const marcarRevisado = useMarkDealsReviewed();

  const [busca, setBusca] = useState('');
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [mostrarComTarefa, setMostrarComTarefa] = useState(false);

  const deals = useMemo<StagnantDeal[]>(() => data?.deals ?? [], [data?.deals]);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return deals.filter(d => {
      if (!mostrarComTarefa && d.has_task) return false;
      if (!termo) return true;
      return (
        (d.client_name ?? '').toLowerCase().includes(termo) ||
        (d.product_name ?? '').toLowerCase().includes(termo)
      );
    });
  }, [deals, busca, mostrarComTarefa]);

  const semTarefa = deals.filter(d => !d.has_task).length;
  const valorEmRisco = deals
    .filter(d => !d.has_task)
    .reduce((s, d) => s + Number(d.amount ?? 0), 0);

  const alternar = (id: string) => {
    setSelecionados(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const todosVisiveisMarcados =
    visiveis.length > 0 && visiveis.every(d => selecionados.has(d.id));

  const alternarTodos = () => {
    setSelecionados(prev => {
      const next = new Set(prev);
      if (todosVisiveisMarcados) visiveis.forEach(d => next.delete(d.id));
      else visiveis.forEach(d => next.add(d.id));
      return next;
    });
  };

  const limparSelecao = () => setSelecionados(new Set());

  if (isError) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="py-6 flex flex-col items-center gap-2 text-center">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <p className="text-sm text-destructive">
            Não foi possível carregar os deals esquecidos: {(error as Error).message}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass border-border/50">
      <CardHeader className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-section-title text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Deals Esquecidos
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Vendas abertas sem movimento há mais de {data?.thresholdDays ?? '…'} dias.
              {semTarefa > 0 && (
                <>
                  {' '}
                  <span className="text-warning font-medium">
                    {semTarefa} sem tarefa de acompanhamento · {fmtBRL(valorEmRisco)}{' '}
                    parados
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={busca}
                onChange={e => setBusca(e.target.value)}
                placeholder="Cliente ou produto..."
                className="h-8 pl-7 w-48 text-xs"
                aria-label="Buscar deal esquecido"
              />
            </div>
            <select
              aria-label="Limite de dias parado"
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              value={dias ?? ''}
              onChange={e => {
                setDias(e.target.value ? Number(e.target.value) : undefined);
                limparSelecao();
              }}
            >
              <option value="">Limite padrão</option>
              <option value="7">+7 dias</option>
              <option value="14">+14 dias</option>
              <option value="30">+30 dias</option>
              <option value="60">+60 dias</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label="Atualizar lista"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-muted-foreground">
            <Checkbox
              checked={mostrarComTarefa}
              onCheckedChange={v => setMostrarComTarefa(v === true)}
            />
            Incluir deals que já têm tarefa
          </label>
          <span className="text-muted-foreground">
            {deals.length} deals · {visiveis.length} na lista
          </span>
        </div>
      </CardHeader>

      <CardContent>
        {selecionados.size > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
            <span className="text-xs font-medium">
              {selecionados.size} selecionado(s)
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => criarTarefas.mutate()}
              disabled={criarTarefas.isPending}
            >
              {criarTarefas.isPending ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <ListPlus className="h-3 w-3 mr-1" />
              )}
              Gerar tarefas de follow-up
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                marcarRevisado.mutate([...selecionados], { onSuccess: limparSelecao })
              }
              disabled={marcarRevisado.isPending}
            >
              {marcarRevisado.isPending ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <CheckCheck className="h-3 w-3 mr-1" />
              )}
              Marcar como revisado
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              onClick={limparSelecao}
            >
              Limpar seleção
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : visiveis.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Nenhum deal esquecido
            {mostrarComTarefa ? '' : ' sem tarefa de acompanhamento'}.
            <div className="text-xs mt-1">
              Time em dia: toda venda aberta teve movimento dentro do limite.
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center gap-2 px-2 pb-1 text-[10px] uppercase text-muted-foreground">
              <Checkbox
                checked={todosVisiveisMarcados}
                onCheckedChange={alternarTodos}
                aria-label="Selecionar todos os deals visíveis"
              />
              <span className="flex-1">Deal</span>
              <span className="w-20 text-right">Valor</span>
              <span className="w-24 text-right">Parado há</span>
              <span className="w-20 text-right">Tarefa</span>
            </div>
            {visiveis.map(d => {
              const marcado = selecionados.has(d.id);
              const critico = d.days_stagnant > (data?.thresholdDays ?? 14) * 2;
              return (
                <div
                  key={d.id}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-2 transition-colors ${
                    marcado
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-border/40 hover:bg-muted/30'
                  }`}
                >
                  <Checkbox
                    checked={marcado}
                    onCheckedChange={() => alternar(d.id)}
                    aria-label={`Selecionar ${d.client_name ?? d.id}`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {d.client_name ?? 'Cliente sem nome'}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {d.product_name ?? 'Produto não informado'} ·{' '}
                      {STATUS_LABEL[d.status] ?? d.status}
                    </div>
                  </div>
                  <div className="w-20 text-right text-xs tabular-nums">
                    {fmtBRL(d.amount)}
                  </div>
                  <div className="w-24 text-right">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        critico
                          ? 'border-destructive/40 text-destructive'
                          : 'border-warning/40 text-warning'
                      }`}
                    >
                      {d.days_stagnant}d
                    </Badge>
                  </div>
                  <div className="w-20 text-right text-[10px]">
                    {d.has_task ? (
                      <span className="text-success">com tarefa</span>
                    ) : (
                      <span className="text-muted-foreground">sem tarefa</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
