/**
 * Cadastro e lista de pedidos de compra ao fornecedor.
 *
 * Entrada na UI do que até aqui só tinha leitor: `supplier_orders` e
 * `supplier_order_items` alimentam o painel de compras por fornecedor
 * (`bi_compras_por_fornecedor`) e a pontualidade de entrega
 * (`prazo_pontualidade_painel`), mas nenhuma tela gravava nelas.
 */
import { useState } from 'react';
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
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, ShoppingCart, Trash2, Truck } from 'lucide-react';
import {
  useSupplierOrderList,
  useSupplierOrderMutations,
  totalDoPedido,
  type NovoItemDePedido,
} from '@/hooks/suppliers/useSupplierOrders';
import { useProducts } from '@/hooks/useProducts';

interface FornecedorOpcao {
  id: string;
  name: string;
}

interface SupplierOrdersCardProps {
  suppliers: FornecedorOpcao[] | undefined;
}

const ROTULO_STATUS: Record<string, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

const moeda = (valor: number) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const dataCurta = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR') : '—';

const hojeISO = () => new Date().toISOString().slice(0, 10);

const itemVazio = (): NovoItemDePedido => ({
  product_id: '',
  quantity: 1,
  unit_price: 0,
});

export function SupplierOrdersCard({ suppliers }: SupplierOrdersCardProps) {
  const { data: pedidos, isLoading, error } = useSupplierOrderList();
  const { data: produtos } = useProducts();
  const {
    criarPedido,
    registrarEntrega,
    excluirPedido,
    isCriandoPedido,
    isRegistrandoEntrega,
    isExcluindoPedido,
  } = useSupplierOrderMutations();

  const [isOpen, setIsOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<NovoItemDePedido[]>([itemVazio()]);

  const itensValidos = items.filter(i => i.product_id !== '' && i.quantity > 0);
  const podeSalvar = supplierId !== '' && itensValidos.length > 0 && !isCriandoPedido;

  const limparFormulario = () => {
    setSupplierId('');
    setOrderNumber('');
    setExpectedDelivery('');
    setNotes('');
    setItems([itemVazio()]);
  };

  const alterarItem = (indice: number, mudanca: Partial<NovoItemDePedido>) => {
    setItems(atual =>
      atual.map((item, i) => (i === indice ? { ...item, ...mudanca } : item))
    );
  };

  const handleSalvar = () => {
    if (!podeSalvar) return;
    criarPedido({
      supplier_id: supplierId,
      order_number: orderNumber,
      expected_delivery: expectedDelivery || null,
      notes,
      items: itensValidos,
    });
    setIsOpen(false);
    limparFormulario();
  };

  return (
    <Card className="glass border-border/40 hover-lift-sm">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-section-title flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            Pedidos de Compra
          </CardTitle>
          <CardDescription>
            Alimentam o painel de compras por fornecedor e a pontualidade de entrega
          </CardDescription>
        </div>
        <Dialog
          open={isOpen}
          onOpenChange={aberto => {
            setIsOpen(aberto);
            if (!aberto) limparFormulario();
          }}
        >
          <DialogTrigger asChild>
            <Button className="gap-2" disabled={!suppliers || suppliers.length === 0}>
              <Plus className="h-4 w-4" />
              Novo Pedido
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Registrar Pedido de Compra</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Fornecedor *</Label>
                  <Select value={supplierId} onValueChange={setSupplierId}>
                    <SelectTrigger aria-label="Fornecedor">
                      <SelectValue placeholder="Selecione o fornecedor" />
                    </SelectTrigger>
                    <SelectContent>
                      {(suppliers ?? []).map(f => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Número do Pedido</Label>
                  <Input
                    value={orderNumber}
                    onChange={e => setOrderNumber(e.target.value)}
                    placeholder="PC-0001"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pedido-previsao">Previsão de Entrega</Label>
                <Input
                  id="pedido-previsao"
                  type="date"
                  value={expectedDelivery}
                  onChange={e => setExpectedDelivery(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Itens *</Label>
                {items.map((item, indice) => (
                  <div
                    key={indice}
                    className="grid gap-2 sm:grid-cols-[1fr,80px,110px,40px]"
                  >
                    <Select
                      value={item.product_id}
                      onValueChange={valor => alterarItem(indice, { product_id: valor })}
                    >
                      <SelectTrigger aria-label={`Produto do item ${indice + 1}`}>
                        <SelectValue placeholder="Produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {(produtos ?? []).map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min={1}
                      aria-label={`Quantidade do item ${indice + 1}`}
                      value={item.quantity}
                      onChange={e =>
                        alterarItem(indice, { quantity: Number(e.target.value) || 0 })
                      }
                    />
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      aria-label={`Preço unitário do item ${indice + 1}`}
                      value={item.unit_price}
                      onChange={e =>
                        alterarItem(indice, { unit_price: Number(e.target.value) || 0 })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover item ${indice + 1}`}
                      disabled={items.length === 1}
                      onClick={() =>
                        setItems(atual => atual.filter((_, i) => i !== indice))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => setItems(atual => [...atual, itemVazio()])}
                >
                  <Plus className="h-3 w-3" />
                  Adicionar item
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pedido-observacoes">Observações</Label>
                <Textarea
                  id="pedido-observacoes"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Condição de pagamento, frete, etc."
                />
              </div>

              <div className="text-right text-sm text-muted-foreground">
                Total do pedido:{' '}
                <span className="font-medium text-foreground">
                  {moeda(totalDoPedido(itensValidos))}
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSalvar} disabled={!podeSalvar}>
                {isCriandoPedido ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="py-8 text-center text-sm text-destructive">
            Não foi possível carregar os pedidos de compra: {error.message}
          </div>
        ) : !pedidos || pedidos.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <p>Nenhum pedido de compra registrado.</p>
            <p className="text-sm">
              Enquanto não houver pedido, o painel de compras por fornecedor fica vazio.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Previsão</TableHead>
                <TableHead>Entrega</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pedidos.map(pedido => (
                <TableRow key={pedido.id}>
                  <TableCell className="font-medium">
                    {pedido.order_number ?? '—'}
                  </TableCell>
                  <TableCell>{pedido.suppliers?.name ?? 'Sem fornecedor'}</TableCell>
                  <TableCell>{pedido.supplier_order_items?.length ?? 0}</TableCell>
                  <TableCell>{moeda(Number(pedido.total_amount))}</TableCell>
                  <TableCell>{dataCurta(pedido.expected_delivery)}</TableCell>
                  <TableCell>{dataCurta(pedido.actual_delivery)}</TableCell>
                  <TableCell>
                    <Badge variant={pedido.actual_delivery ? 'outline' : 'secondary'}>
                      {ROTULO_STATUS[pedido.status ?? ''] ?? pedido.status ?? '—'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {!pedido.actual_delivery && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Registrar entrega do pedido ${pedido.order_number ?? pedido.id}`}
                          disabled={isRegistrandoEntrega}
                          onClick={() =>
                            registrarEntrega({
                              id: pedido.id,
                              actual_delivery: hojeISO(),
                            })
                          }
                        >
                          <Truck className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Excluir pedido ${pedido.order_number ?? pedido.id}`}
                        disabled={isExcluindoPedido}
                        onClick={() => excluirPedido(pedido.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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
