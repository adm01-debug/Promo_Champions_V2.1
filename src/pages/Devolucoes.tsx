import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { PackageX } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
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
  FRENTES,
  ROTULO_DESFECHO,
  ROTULO_FRENTE,
  ROTULO_SITUACAO,
  proximaAcao,
  rotuloDaAcao,
  textoDaRecusa,
  useAbrirDevolucao,
  useCasoDevolucao,
  useCasosDevolucao,
  useItensDoPedido,
  useMudarSituacaoDaFrente,
  usePedidosParaDevolucao,
  type CasoDevolucao,
  type Frente,
  type ItemParaAbrir,
  type SituacaoFrente,
  type TipoCaso,
  MOTIVOS,
  type MotivoCodigo,
} from '@/hooks/orders/useDevolucao';

const formatarQuando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Uma chave nova por abertura: dois cliques nao viram dois casos. */
function novaChave(): string {
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function FormularioDeAbertura({ onAbriu }: { onAbriu: (casoId: string) => void }) {
  const pedidos = usePedidosParaDevolucao();
  const [orderId, setOrderId] = useState('');
  const itensPedido = useItensDoPedido(orderId || undefined);
  const [tipo, setTipo] = useState<TipoCaso>('devolucao');
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState('');
  const [motivoCodigo, setMotivoCodigo] = useState<MotivoCodigo | ''>('');
  const [coletar, setColetar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [chave, setChave] = useState(() => novaChave());
  const abrir = useAbrirDevolucao();

  const itens = useMemo<ItemParaAbrir[]>(
    () =>
      Object.entries(quantidades)
        .map(([item_id, v]) => ({ item_id, quantidade: Math.trunc(Number(v)) }))
        .filter(i => Number.isFinite(i.quantidade) && i.quantidade > 0),
    [quantidades]
  );

  const limparPedido = (novo: string) => {
    setOrderId(novo);
    setQuantidades({});
    setErro(null);
  };

  const enviar = () => {
    setErro(null);
    if (!orderId) return setErro('Escolha o pedido.');
    if (itens.length === 0) return setErro('Informe a quantidade de pelo menos um item.');
    if (!motivoCodigo) return setErro('Escolha o tipo do motivo.');
    if (motivo.trim().length < 5) return setErro('Explique o motivo (mínimo 5 letras).');
    for (const i of itens) {
      const noPedido = itensPedido.data?.find(p => p.id === i.item_id)?.quantity ?? 0;
      if (i.quantidade > noPedido) {
        return setErro('Quantidade maior que a do pedido.');
      }
    }
    abrir.mutate(
      {
        orderId,
        tipo,
        itens,
        motivo: motivo.trim(),
        motivoCodigo,
        coletar,
        chaveEnvio: chave,
      },
      {
        onSuccess: caso => {
          setChave(novaChave());
          setQuantidades({});
          setMotivo('');
          setMotivoCodigo('');
          setColetar(false);
          onAbriu(caso.caso_id);
        },
        onError: e => setErro(textoDaRecusa(e)),
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Registrar devolução ou troca</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="pedido">Pedido</Label>
            {pedidos.isLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : pedidos.isError ? (
              <div role="alert" className="space-y-2 text-sm">
                <p className="text-destructive">Não foi possível carregar os pedidos.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void pedidos.refetch()}
                >
                  Tentar de novo
                </Button>
              </div>
            ) : (
              <Select value={orderId} onValueChange={limparPedido}>
                <SelectTrigger id="pedido">
                  <SelectValue placeholder="Escolha o pedido" />
                </SelectTrigger>
                <SelectContent>
                  {(pedidos.data ?? []).map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      Pedido {p.order_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="tipo">Tipo</Label>
            <Select value={tipo} onValueChange={v => setTipo(v as TipoCaso)}>
              <SelectTrigger id="tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="devolucao">Devolução</SelectItem>
                <SelectItem value="troca">Troca</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {orderId && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Itens do pedido</p>
            {itensPedido.isLoading && <Skeleton className="h-16 w-full" />}
            {itensPedido.isError && (
              <div role="alert" className="space-y-2 text-sm">
                <p className="text-destructive">
                  Não foi possível carregar os itens do pedido.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void itensPedido.refetch()}
                >
                  Tentar de novo
                </Button>
              </div>
            )}
            {itensPedido.data?.length === 0 && (
              <p className="text-sm text-muted-foreground">Este pedido não tem itens.</p>
            )}
            {(itensPedido.data ?? []).map(item => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-md border p-2 text-sm"
              >
                <span className="flex-1">
                  {item.product_name}{' '}
                  <span className="text-muted-foreground">
                    ({item.quantity} no pedido)
                  </span>
                </span>
                <Label htmlFor={`qtd-${item.id}`} className="sr-only">
                  Quantidade de {item.product_name}
                </Label>
                <Input
                  id={`qtd-${item.id}`}
                  type="number"
                  min={0}
                  max={item.quantity}
                  className="w-24"
                  value={quantidades[item.id] ?? ''}
                  onChange={e =>
                    setQuantidades(q => ({ ...q, [item.id]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor="motivo-codigo">Tipo do motivo</Label>
          <select
            id="motivo-codigo"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={motivoCodigo}
            onChange={e => setMotivoCodigo(e.target.value as MotivoCodigo | '')}
          >
            <option value="">Escolha...</option>
            {Object.entries(MOTIVOS).map(([codigo, rotulo]) => (
              <option key={codigo} value={codigo}>
                {rotulo}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="motivo">Motivo</Label>
          <Input
            id="motivo"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            placeholder="O que o cliente pediu e por que"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={coletar}
            onChange={e => setColetar(e.target.checked)}
          />
          A mercadoria precisa ser coletada no cliente
        </label>

        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}

        <Button onClick={enviar} disabled={abrir.isPending}>
          {abrir.isPending ? 'Registrando...' : 'Registrar caso'}
        </Button>
      </CardContent>
    </Card>
  );
}

/** Situacao do caso ou da frente em palavras: o historico guarda o codigo. */
const rotulo = (codigo: string) =>
  ({ ...ROTULO_SITUACAO, aberta: 'Aberta' })[codigo as SituacaoFrente] ?? codigo;

function FrenteDoCaso({
  casoId,
  frente,
}: {
  casoId: string;
  frente: CasoDevolucao['frentes'][number];
}) {
  const mudar = useMudarSituacaoDaFrente();
  const acoes = proximaAcao(frente.situacao);
  const [seguinte] = acoes;
  const [observacao, setObservacao] = useState('');

  if (!seguinte) {
    return (
      <div
        className="flex items-center justify-between rounded-md border p-2 text-sm"
        data-frente={frente.frente}
      >
        <span>{ROTULO_FRENTE[frente.frente]}</span>
        <Badge variant={frente.situacao === 'concluida' ? 'default' : 'outline'}>
          {ROTULO_SITUACAO[frente.situacao]}
        </Badge>
      </div>
    );
  }

  const avancar = (para: SituacaoFrente) => {
    mudar.mutate({
      casoId,
      frente: frente.frente,
      para,
      versao: frente.versao,
      observacao: observacao.trim() || null,
    });
  };

  return (
    <div className="space-y-2 rounded-md border p-2 text-sm" data-frente={frente.frente}>
      <div className="flex items-center justify-between gap-2">
        <span>{ROTULO_FRENTE[frente.frente]}</span>
        <Badge variant={frente.situacao === 'em_andamento' ? 'secondary' : 'outline'}>
          {ROTULO_SITUACAO[frente.situacao]}
        </Badge>
      </div>
      <Input
        aria-label={`Observação de ${ROTULO_FRENTE[frente.frente]}`}
        value={observacao}
        onChange={e => setObservacao(e.target.value)}
        placeholder="Observação (opcional)"
      />
      <div className="flex gap-2">
        <Button size="sm" disabled={mudar.isPending} onClick={() => avancar(seguinte)}>
          {rotuloDaAcao(seguinte)}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={mudar.isPending}
          onClick={() => avancar('cancelada')}
        >
          Cancelar frente
        </Button>
      </div>
    </div>
  );
}

function DetalheDoCaso({ casoId }: { casoId: string }) {
  const caso = useCasoDevolucao(casoId);
  if (caso.isLoading) return <Skeleton className="h-48 w-full" />;
  if (caso.isError) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p className="text-destructive">Não foi possível carregar o caso.</p>
        <Button size="sm" variant="outline" onClick={() => void caso.refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  if (!caso.data) {
    return <p className="text-sm text-muted-foreground">Caso não encontrado.</p>;
  }
  const c = caso.data;
  const encerrado = !!c.encerrado_em || !!c.desfecho;
  return (
    <div className="space-y-4" data-caso={c.id}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="secondary">{c.tipo === 'troca' ? 'Troca' : 'Devolução'}</Badge>
        <Badge variant={encerrado ? 'outline' : 'default'}>
          {encerrado
            ? `Desfecho: ${ROTULO_DESFECHO[c.desfecho ?? ''] ?? c.desfecho ?? 'encerrado'}`
            : 'Em acompanhamento'}
        </Badge>
        <span className="text-muted-foreground">
          Aberto em {formatarQuando(c.aberto_em)}
        </span>
      </div>

      <div>
        <p className="text-sm font-medium">Itens</p>
        <ul className="space-y-1 text-sm">
          {(c.itens ?? []).map(i => (
            <li key={i.item_id}>
              {i.produto} - {i.quantidade} un.
            </li>
          ))}
        </ul>
        <p className="mt-1 text-sm text-muted-foreground">Motivo: {c.motivo}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {FRENTES.map(frente => {
          const dados = (c.frentes ?? []).find(f => f.frente === frente) as
            CasoDevolucao['frentes'][number] | undefined;
          return dados ? (
            <FrenteDoCaso key={frente} casoId={c.id} frente={dados} />
          ) : (
            <Badge key={frente} variant="outline">
              {ROTULO_FRENTE[frente as Frente]}: sem frente
            </Badge>
          );
        })}
      </div>

      {!!c.historico?.length && (
        <div>
          <p className="text-sm font-medium">Histórico</p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {c.historico.map((h, i) => (
              <li key={`${h.quando}-${i}`}>
                {formatarQuando(h.quando)} -{' '}
                {h.frente ? `${ROTULO_FRENTE[h.frente]}: ` : ''}
                {h.de ? `${rotulo(h.de)} -> ${rotulo(h.para)}` : rotulo(h.para)}
                {h.observacao ? ` (${h.observacao})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Devoluções() {
  const casos = useCasosDevolucao();
  const [selecionado, setSelecionado] = useState<string | null>(null);

  return (
    <div className="space-y-6 p-6">
      <Helmet>
        <title>Devoluções e trocas | Promo Champions</title>
      </Helmet>
      <PageHeader
        icon={<PackageX className="h-6 w-6 text-primary" />}
        title="Devoluções e trocas"
        subtitle="Registre a devolução ou troca pedida pelo cliente e acompanhe logística, nota e reposição."
      />

      <FormularioDeAbertura onAbriu={setSelecionado} />

      {casos.isLoading && <Skeleton className="h-40 w-full" />}
      {casos.isError ? (
        <div role="alert" className="space-y-2 text-sm">
          <p className="text-destructive">Não foi possível carregar os casos.</p>
          <Button size="sm" variant="outline" onClick={() => void casos.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : casos.data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma devolução ou troca registrada ainda.
        </p>
      ) : (
        <div className="space-y-3">
          {(casos.data ?? []).map(c => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">
                  Pedido {c.numero} - {c.tipo === 'troca' ? 'Troca' : 'Devolução'}
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Abrir caso do pedido ${c.numero}`}
                  onClick={() => setSelecionado(c.id)}
                >
                  Acompanhar
                </Button>
              </CardHeader>
              <CardContent>
                {selecionado === c.id ? (
                  <DetalheDoCaso casoId={c.id} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Aberto em {formatarQuando(c.aberto_em)}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
