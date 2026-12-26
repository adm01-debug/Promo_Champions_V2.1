import { useState } from 'react';
import { FilePenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { formatBRL } from '@/lib/money';
import type { OrderItemRow, OrderRow } from '@/hooks/orders/useOrder';
import {
  useAlteracoesPedido,
  useSolicitarAlteracao,
} from '@/hooks/orders/useAlteracaoPedido';
import { AlteracaoPedidoResumo } from './AlteracaoPedidoResumo';

interface Props {
  pedido: OrderRow;
  itens: OrderItemRow[];
}

type Rascunho = Record<string, { quantidade: string; preco: string }>;

const LINHA_VAZIA = { quantidade: '', preco: '' };

const rascunhoDe = (itens: OrderItemRow[]): Rascunho =>
  Object.fromEntries(
    itens.map(i => [
      i.id,
      { quantidade: String(i.quantity), preco: String(i.unit_price) },
    ])
  );

/** Pedido formalizado não se edita: pede-se a alteração, que passa por 4 áreas e pelo cliente. */
export function AlteracaoPedidoCard({ pedido, itens }: Props) {
  const [aberto, setAberto] = useState(false);
  const [rascunho, setRascunho] = useState<Rascunho>({});
  const [prazo, setPrazo] = useState('');
  const [outras, setOutras] = useState('');
  const [motivo, setMotivo] = useState('');
  const alteracoes = useAlteracoesPedido(pedido.id);
  const solicitar = useSolicitarAlteracao();

  const emFase = pedido.status === 'confirmed' || pedido.status === 'preparing';
  const lista = alteracoes.data ?? [];
  const temAberta = lista.some(
    a => a.status === 'em_aprovacao' || a.status === 'aguardando_cliente'
  );

  const linhas = itens.map(i => {
    const r = rascunho[i.id];
    const quantidade = Number(r?.quantidade ?? i.quantity);
    const preco = Number(r?.preco ?? i.unit_price);
    return {
      item: i,
      quantidade,
      preco,
      valida:
        (r?.quantidade ?? '0').trim() !== '' &&
        (r?.preco ?? '0').trim() !== '' &&
        Number.isInteger(quantidade) &&
        quantidade >= 0 &&
        Number.isFinite(preco) &&
        preco >= 0,
      mudou: quantidade !== i.quantity || preco !== Number(i.unit_price),
    };
  });
  const mudadas = linhas.filter(l => l.mudou);
  const validas = linhas.every(l => l.valida);
  const total =
    Number(pedido.total) +
    linhas.reduce(
      (s, l) => s + l.quantidade * l.preco - l.item.quantity * Number(l.item.unit_price),
      0
    );
  const temMudanca = mudadas.length > 0 || prazo !== '' || outras.trim() !== '';
  const podeEnviar =
    validas && temMudanca && motivo.trim().length >= 5 && !solicitar.isPending;

  const abrir = (valor: boolean) => {
    setAberto(valor);
    if (valor) {
      setRascunho(rascunhoDe(itens));
      setPrazo('');
      setOutras('');
      setMotivo('');
    }
  };
  const editar = (id: string, campo: 'quantidade' | 'preco', valor: string) =>
    setRascunho(r => ({
      ...r,
      [id]: { ...LINHA_VAZIA, ...r[id], [campo]: valor },
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FilePenLine className="h-4 w-4 text-primary" />
          Alteração do pedido
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {alteracoes.isLoading && <Skeleton className="h-10 w-full" />}
        {alteracoes.isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar as alterações deste pedido.
            </p>
            <Button size="sm" variant="outline" onClick={() => alteracoes.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {alteracoes.isSuccess && lista.length === 0 && (
          <p className="text-muted-foreground">Nenhuma alteração pedida.</p>
        )}
        {lista.map(a => (
          <div key={a.id} className="border-b pb-3 last:border-b-0">
            <AlteracaoPedidoResumo alteracao={a} />
          </div>
        ))}

        {!emFase && (
          <p className="text-xs text-muted-foreground">
            Só pedido formalizado e ainda não despachado passa por alteração.
          </p>
        )}
        {emFase && !pedido.quote_id && (
          <p className="text-xs text-muted-foreground">
            Este pedido não tem orçamento de origem, onde a nova aprovação do cliente
            ficaria anexada: não dá para alterar por aqui.
          </p>
        )}
        {emFase && pedido.quote_id && alteracoes.isSuccess && (
          <Dialog open={aberto} onOpenChange={abrir}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" disabled={temAberta}>
                Pedir alteração
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Pedir alteração do pedido</DialogTitle>
                <DialogDescription>
                  Comercial, Compras, Financeiro e Arte-final aprovam; depois o cliente
                  aprova de novo por e-mail. Até lá o pedido segue como está.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                {linhas.map(({ item }) => (
                  <fieldset key={item.id} className="space-y-1">
                    <legend className="font-medium">{item.product_name}</legend>
                    <div className="flex gap-3">
                      <div>
                        <Label htmlFor={`alt-qtd-${item.id}`}>Quantidade</Label>
                        <Input
                          id={`alt-qtd-${item.id}`}
                          type="number"
                          min={0}
                          step={1}
                          value={rascunho[item.id]?.quantidade ?? ''}
                          onChange={e => editar(item.id, 'quantidade', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`alt-preco-${item.id}`}>
                          Preço unitário (R$)
                        </Label>
                        <Input
                          id={`alt-preco-${item.id}`}
                          type="number"
                          min={0}
                          step="0.01"
                          value={rascunho[item.id]?.preco ?? ''}
                          onChange={e => editar(item.id, 'preco', e.target.value)}
                        />
                      </div>
                    </div>
                  </fieldset>
                ))}
                <p className="text-xs text-muted-foreground">
                  Quantidade 0 retira o item. Produto novo entra por outro orçamento.
                </p>
                <div>
                  <Label htmlFor="alt-prazo">Novo prazo de entrega (se mudar)</Label>
                  <Input
                    id="alt-prazo"
                    type="date"
                    value={prazo}
                    onChange={e => setPrazo(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="alt-outras">
                    Outras mudanças (endereço, arte, cor)
                  </Label>
                  <Textarea
                    id="alt-outras"
                    rows={2}
                    value={outras}
                    onChange={e => setOutras(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="alt-motivo">Motivo da alteração</Label>
                  <Textarea
                    id="alt-motivo"
                    rows={2}
                    value={motivo}
                    onChange={e => setMotivo(e.target.value)}
                  />
                </div>
                {validas ? (
                  <p>
                    Total: {formatBRL(Number(pedido.total), { decimals: 2 })} →{' '}
                    <strong>{formatBRL(total, { decimals: 2 })}</strong>
                  </p>
                ) : (
                  <p role="alert" className="text-xs text-destructive">
                    Confira as quantidades (inteiras) e os preços.
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setAberto(false)}>
                  Voltar
                </Button>
                <Button
                  disabled={!podeEnviar}
                  onClick={() =>
                    solicitar.mutate(
                      {
                        orderId: pedido.id,
                        itens: mudadas.map(l => ({
                          item_id: l.item.id,
                          quantidade: l.quantidade,
                          preco: l.preco,
                        })),
                        motivo,
                        prazoNovo: prazo || null,
                        outrasMudancas: outras.trim() || null,
                      },
                      { onSuccess: () => setAberto(false) }
                    )
                  }
                >
                  Enviar para aprovação
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}
