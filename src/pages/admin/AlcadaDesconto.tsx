import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useSalespeople } from '@/hooks/sales/useSalespeople';
import {
  useAlcadasVigentes,
  useHistoricoAlcada,
  useDefinirAlcada,
  useEncerrarAlcada,
  useFilaDesconto,
  useDecidirDesconto,
  type FilaDescontoLinha,
  type AlcadaAtiva,
} from '@/hooks/comercial/useAlcadaDesconto';
import { margemDoDesconto } from '@/lib/pricing/margemDoDesconto';
import { Percent, Clock, AlertTriangle, Check, X, ShieldCheck } from 'lucide-react';

const PADRAO_DO_DONO = 10;

/** 'AAAA-MM-DD' em dd/mm/aaaa sem passar por Date, que volta um dia no Brasil. */
const dataBR = (iso: string) => iso.split('-').reverse().join('/');

function brl(valor: number | null | undefined) {
  if (valor === null || valor === undefined) return '—';
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pct(valor: number | null | undefined) {
  if (valor === null || valor === undefined) return '—';
  return `${Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}

/**
 * Margem a mostrar. Pendente: segue o percentual que está sendo concedido, não o
 * pedido. Já decidido: vale o que ficou registrado.
 */
function margemDaLinha(linha: FilaDescontoLinha, concedido: string) {
  const semCusto = !linha.custo_total;
  const previa =
    linha.status === 'pending'
      ? margemDoDesconto(
          linha.valor_original,
          linha.custo_total,
          concedido.trim() === '' ? Number.NaN : Number(concedido)
        )
      : null;
  if (!previa) {
    return {
      semCusto,
      abaixo: linha.abaixo_de_2x_custo,
      liquido: linha.valor_pedido,
      margemValor: linha.margem_valor,
      margemPct: linha.margem_percentual,
    };
  }
  return {
    semCusto,
    abaixo: previa.abaixoDe2xCusto,
    liquido: previa.liquido,
    margemValor: previa.margemValor,
    margemPct: previa.margemPct,
  };
}

function AvisosDeMargem({
  semCusto,
  percentualAbaixo,
}: {
  semCusto: boolean;
  /** Percentual que deixa a venda abaixo de 2x o custo; nulo quando não deixa. */
  percentualAbaixo: number | null;
}) {
  return (
    <>
      {semCusto && (
        <p role="status" className="text-xs text-status-warning">
          O orcamento veio sem custo: o sistema nao sabe se a venda fica abaixo de 2x.
          Confira antes de aprovar.
        </p>
      )}
      {percentualAbaixo !== null && (
        <p role="status" className="text-xs text-destructive">
          Com {pct(percentualAbaixo)} a venda sai por menos de 2x o custo. Voce pode
          aprovar; o Financeiro ainda pode recusar.
        </p>
      )}
    </>
  );
}

/** Linha da fila: margem em destaque, aviso quando a venda fica abaixo de 2x o custo. */
function LinhaFila({
  linha,
  onDecidir,
  salvando,
}: {
  linha: FilaDescontoLinha;
  onDecidir: (
    decisao: 'approved' | 'rejected',
    percentual: number,
    comentario: string,
    margemExibida: number | null
  ) => void;
  salvando: boolean;
}) {
  const [concedido, setConcedido] = useState(
    String(linha.percentual_pedido ?? linha.alcada_percentual ?? '')
  );
  const [comentario, setComentario] = useState('');
  const pendente = linha.status === 'pending';
  const { semCusto, abaixo, liquido, margemValor, margemPct } = margemDaLinha(
    linha,
    concedido
  );

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {linha.orcamento ?? 'Orcamento'} · {linha.cliente ?? 'Cliente nao informado'}
          </p>
          <p className="text-sm text-muted-foreground">
            Vendedor: {linha.vendedor ?? '—'} · pedido em{' '}
            {new Date(linha.solicitado_em).toLocaleString('pt-BR')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            Pede {pct(linha.percentual_pedido)} · alcada {pct(linha.alcada_percentual)}
          </Badge>
          {abaixo && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3 w-3" /> abaixo de 2x o custo
            </Badge>
          )}
          {semCusto && (
            <Badge variant="outline" className="gap-1 text-status-warning">
              <AlertTriangle className="h-3 w-3" /> margem nao conferida
            </Badge>
          )}
          {pendente && linha.horas_restantes !== null && (
            <Badge
              variant={Number(linha.horas_restantes) <= 1 ? 'destructive' : 'secondary'}
              className="gap-1"
            >
              <Clock className="h-3 w-3" /> {Number(linha.horas_restantes).toFixed(1)}h
              restantes
            </Badge>
          )}
          {!pendente && <Badge>{linha.status}</Badge>}
        </div>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-4">
        <div>
          <p className="text-muted-foreground">Valor do orcamento</p>
          <p className="font-medium">{brl(linha.valor_original)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Valor com desconto</p>
          <p className="font-medium">{brl(liquido)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Custo informado</p>
          <p className="font-medium">{brl(linha.custo_total)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Margem</p>
          <p className={abaixo ? 'font-medium text-destructive' : 'font-medium'}>
            {brl(margemValor)} ({pct(margemPct)})
          </p>
        </div>
      </div>

      <AvisosDeMargem
        semCusto={semCusto}
        percentualAbaixo={pendente && abaixo ? Number(concedido) : null}
      />

      {linha.justificativa && (
        <p className="text-sm">
          <span className="text-muted-foreground">Motivo: </span>
          {linha.justificativa}
        </p>
      )}

      {pendente ? (
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <Label htmlFor={`concedido-${linha.request_id}`}>Percentual concedido</Label>
            <Input
              id={`concedido-${linha.request_id}`}
              className="w-28"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={concedido}
              onChange={e => setConcedido(e.target.value)}
            />
          </div>
          <div className="min-w-[220px] flex-1">
            <Label htmlFor={`comentario-${linha.request_id}`}>Comentario</Label>
            <Input
              id={`comentario-${linha.request_id}`}
              value={comentario}
              placeholder="Por que aprova ou recusa"
              onChange={e => setComentario(e.target.value)}
            />
          </div>
          <Button
            disabled={salvando}
            onClick={() =>
              onDecidir('approved', Number(concedido), comentario, margemValor)
            }
          >
            <Check className="mr-1 h-4 w-4" /> Aprovar
          </Button>
          <Button
            variant="outline"
            disabled={salvando}
            onClick={() =>
              onDecidir('rejected', Number(concedido), comentario, margemValor)
            }
          >
            <X className="mr-1 h-4 w-4" /> Recusar
          </Button>
        </div>
      ) : (
        linha.percentual_concedido !== null && (
          <p className="text-sm">
            <span className="text-muted-foreground">Concedido: </span>
            {pct(linha.percentual_concedido)}
          </p>
        )
      )}
    </div>
  );
}

function AbaParametros({
  podeDecidir,
  vendedores,
  vigentes,
  carregandoAlcadas,
  alcadaGeral,
  porVendedor,
}: {
  podeDecidir: boolean;
  vendedores: { id: string; name: string }[] | undefined;
  vigentes: AlcadaAtiva[] | undefined;
  carregandoAlcadas: boolean;
  alcadaGeral: number;
  porVendedor: AlcadaAtiva[];
}) {
  const definir = useDefinirAlcada();
  const encerrar = useEncerrarAlcada();

  const [escopo, setEscopo] = useState<string>('geral');
  const [percentual, setPercentual] = useState(String(PADRAO_DO_DONO));
  const [inicio, setInicio] = useState(new Date().toISOString().slice(0, 10));
  const [fim, setFim] = useState('');
  const [motivo, setMotivo] = useState('');

  const nomeVendedor = (id: string | null) =>
    id ? (vendedores?.find(v => v.id === id)?.name ?? id) : 'Padrao geral';

  const salvar = () => {
    const valor = Number(percentual);
    if (Number.isNaN(valor) || valor < 0 || valor > 100) return;
    definir.mutate({
      percentual: valor,
      salespersonId: escopo === 'geral' ? null : escopo,
      motivo: motivo || null,
      vigenciaInicio: inicio || null,
      vigenciaFim: fim || null,
    });
  };

  return (
    <div className="space-y-4">
      {podeDecidir && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Definir alcada</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-5">
            <div>
              <Label>Vale para</Label>
              <Select value={escopo} onValueChange={setEscopo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="geral">Padrao geral</SelectItem>
                  {(vendedores ?? []).map(v => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="percentual">Percentual maximo</Label>
              <Input
                id="percentual"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={percentual}
                onChange={e => setPercentual(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="inicio">A partir de</Label>
              <Input
                id="inicio"
                type="date"
                value={inicio}
                onChange={e => setInicio(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="fim">Ate (opcional)</Label>
              <Input
                id="fim"
                type="date"
                value={fim}
                onChange={e => setFim(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="motivo">Motivo</Label>
              <Input
                id="motivo"
                value={motivo}
                placeholder="Ex.: campanha de fim de ano"
                onChange={e => setMotivo(e.target.value)}
              />
            </div>
            <div className="sm:col-span-5">
              <Button onClick={salvar} disabled={definir.isPending}>
                Salvar alcada
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                A alcada anterior e encerrada no dia anterior, nunca apagada. Duas alcadas
                do mesmo escopo nao podem valer no mesmo periodo.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Alcadas em vigor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {carregandoAlcadas && (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          )}
          {!carregandoAlcadas && (vigentes ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum parametro gravado ainda: vale o padrao do dono, {PADRAO_DO_DONO}
              %.
            </p>
          )}
          {(vigentes ?? []).map(linha => (
            <div
              key={linha.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">{nomeVendedor(linha.salesperson_id)}</p>
                <p className="text-sm text-muted-foreground">
                  desde {dataBR(linha.vigencia_inicio)}
                  {linha.vigencia_fim ? ` ate ${dataBR(linha.vigencia_fim)}` : ''}
                  {linha.motivo ? ` · ${linha.motivo}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {!linha.vigente && <Badge variant="secondary">agendada</Badge>}
                <Badge variant="outline" className="text-base">
                  {pct(linha.percentual)}
                </Badge>
                {/* O banco so encerra linha aberta e ja iniciada. */}
                {podeDecidir && linha.vigente && !linha.vigencia_fim && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={encerrar.isPending}
                    onClick={() =>
                      encerrar.mutate({
                        id: linha.id,
                        vigenciaFim: new Date().toISOString().slice(0, 10),
                        motivo: 'encerrada pela tela de alcada',
                      })
                    }
                  >
                    Encerrar hoje
                  </Button>
                )}
              </div>
            </div>
          ))}
          {porVendedor.length > 0 && (
            <p className="pt-2 text-xs text-muted-foreground">
              Excecao por vendedor vence o padrao geral. Sem excecao, o vendedor usa{' '}
              {pct(alcadaGeral)}.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** Fila de pedidos que passaram da alcada. */
function AbaFila({
  podeDecidir,
  fila,
  carregandoFila,
}: {
  podeDecidir: boolean;
  fila: FilaDescontoLinha[] | undefined;
  carregandoFila: boolean;
}) {
  const decidir = useDecidirDesconto();

  if (!podeDecidir) {
    return (
      <p className="text-sm text-muted-foreground">
        Somente admin, gestor ou Coordenador Comercial veem a fila.
      </p>
    );
  }
  if (carregandoFila) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if ((fila ?? []).length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum pedido pendente — nenhum vendedor passou da alcada.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {(fila ?? []).map(linha => (
        <LinhaFila
          key={linha.request_id}
          linha={linha}
          salvando={decidir.isPending}
          onDecidir={(decisao, percentualConcedido, comentario, margemExibida) =>
            decidir.mutate({
              requestId: linha.request_id,
              decisao,
              comentario: comentario || null,
              percentualConcedido: Number.isNaN(percentualConcedido)
                ? null
                : percentualConcedido,
              margemExibida,
            })
          }
        />
      ))}
    </div>
  );
}

/** Historico imutavel de mudancas de alcada. */
function AbaHistorico() {
  const { data: historico } = useHistoricoAlcada(100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Historico (nada e apagado)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {(historico ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Sem mudancas registradas.</p>
        )}
        {(historico ?? []).map(h => (
          <div
            key={h.id}
            className="flex flex-wrap items-center gap-3 border-b pb-2 text-sm"
          >
            <Badge variant="secondary">{h.acao}</Badge>
            <span className="font-medium">{h.vendedor}</span>
            <span>
              {pct(h.percentual_anterior)} → {pct(h.percentual)}
            </span>
            <span className="text-muted-foreground">
              {new Date(h.registrado_em).toLocaleString('pt-BR')}
              {h.ator ? ` · ${h.ator}` : ''}
            </span>
            {h.motivo && <span className="text-muted-foreground">· {h.motivo}</span>}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function AlcadaDesconto() {
  const { canApproveCommercialDiscount: podeDecidir } = useUserRoles();

  const { data: vendedores } = useSalespeople();
  const { data: vigentes, isLoading: carregandoAlcadas } = useAlcadasVigentes();
  const { data: fila, isLoading: carregandoFila } = useFilaDesconto('pending');

  const alcadaGeral = useMemo(
    () =>
      (vigentes ?? []).find(a => a.vigente && a.salesperson_id === null)?.percentual ??
      PADRAO_DO_DONO,
    [vigentes]
  );
  const porVendedor = useMemo(
    () => (vigentes ?? []).filter(a => a.salesperson_id !== null),
    [vigentes]
  );

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-center gap-3">
        <Percent className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Alcada de desconto</h1>
          <p className="text-sm text-muted-foreground">
            Padrao da empresa {pct(alcadaGeral)} · acima disso o orcamento trava e o
            Coordenador Comercial decide em ate 2h uteis, sem teto e sem segunda
            instancia.
          </p>
        </div>
        {podeDecidir && (
          <Badge variant="secondary" className="ml-auto gap-1">
            <ShieldCheck className="h-3 w-3" /> voce decide a fila
          </Badge>
        )}
      </header>

      <Tabs defaultValue="parametros">
        <TabsList>
          <TabsTrigger value="parametros">Parametros</TabsTrigger>
          <TabsTrigger value="fila">
            Fila de aprovacao {(fila?.length ?? 0) > 0 ? `(${fila?.length})` : ''}
          </TabsTrigger>
          <TabsTrigger value="historico">Historico</TabsTrigger>
        </TabsList>

        <TabsContent value="parametros">
          <AbaParametros
            podeDecidir={podeDecidir}
            vendedores={vendedores}
            vigentes={vigentes}
            carregandoAlcadas={carregandoAlcadas}
            alcadaGeral={alcadaGeral}
            porVendedor={porVendedor}
          />
        </TabsContent>

        <TabsContent value="fila">
          <AbaFila
            podeDecidir={podeDecidir}
            fila={fila}
            carregandoFila={carregandoFila}
          />
        </TabsContent>

        <TabsContent value="historico">
          <AbaHistorico />
        </TabsContent>
      </Tabs>
    </div>
  );
}
