import { useState } from 'react';
import { PackageOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useAuth } from '@/contexts/AuthContext';
import type { OrderItemRow } from '@/hooks/orders/useOrder';
import {
  STATUS_ENVIO_PARCIAL,
  saldoPorItem,
  useCancelarEnvioParcial,
  useEnviosParciaisDoPedido,
  useSolicitarEnvioParcial,
} from '@/hooks/orders/useEnvioParcial';

interface Props {
  pedidoId: string;
  statusDoPedido: string;
  itens: (OrderItemRow & { eh_frete?: boolean | null })[];
}

/** Vendedor pede para despachar só uma parte; quem autoriza é o Coordenador Comercial. */
export function EnvioParcialCard({ pedidoId, statusDoPedido, itens: linhas }: Props) {
  // Frete e linha de valor, nao peca: nao entra na conta do que pode sair.
  const itens = linhas.filter(i => !i.eh_frete);
  const { user } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [motivo, setMotivo] = useState('');
  const [faturarParcial, setFaturarParcial] = useState(false);
  const envios = useEnviosParciaisDoPedido(pedidoId);
  const solicitar = useSolicitarEnvioParcial();
  const cancelar = useCancelarEnvioParcial();

  const lista = envios.data ?? [];
  const saldo = saldoPorItem(itens, lista);
  const temPendente = lista.some(e => e.status === 'pendente');
  const emFase = statusDoPedido === 'confirmed' || statusDoPedido === 'preparing';

  const escolhidos = itens
    .map(i => ({ item_id: i.id, quantidade: Number(quantidades[i.id] || 0) }))
    .filter(i => i.quantidade !== 0);
  const quantidadesOk = escolhidos.every(
    i =>
      Number.isInteger(i.quantidade) &&
      i.quantidade > 0 &&
      i.quantidade <= (saldo[i.item_id] ?? 0)
  );
  const podeEnviar =
    escolhidos.length > 0 &&
    quantidadesOk &&
    motivo.trim().length >= 5 &&
    faturarParcial &&
    !solicitar.isPending;

  const abrir = (valor: boolean) => {
    setAberto(valor);
    if (valor) {
      setQuantidades({});
      setMotivo('');
      setFaturarParcial(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <PackageOpen className="h-4 w-4 text-primary" />
          Envio parcial
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {envios.isLoading && <Skeleton className="h-10 w-full" />}
        {envios.isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar os envios parciais deste pedido.
            </p>
            <Button size="sm" variant="outline" onClick={() => envios.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {envios.isSuccess && lista.length === 0 && (
          <p className="text-muted-foreground">Nenhum envio parcial pedido.</p>
        )}
        {lista.map(e => (
          <div key={e.id} className="space-y-1 border-b pb-2 last:border-b-0">
            <div className="flex items-start justify-between gap-2">
              <ul>
                {e.itens.map(i => (
                  <li key={i.item_id}>
                    {i.quantidade} × {i.produto}
                  </li>
                ))}
              </ul>
              <Badge variant={STATUS_ENVIO_PARCIAL[e.status].tom}>
                {STATUS_ENVIO_PARCIAL[e.status].rotulo}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(e.solicitado_em).toLocaleString('pt-BR')} · {e.motivo}
            </p>
            {e.observacao && (
              <p className="text-xs text-muted-foreground">Resposta: {e.observacao}</p>
            )}
            {e.status === 'pendente' && e.solicitado_por === user?.id && (
              <Button
                size="sm"
                variant="ghost"
                disabled={cancelar.isPending}
                onClick={() => cancelar.mutate({ id: e.id })}
              >
                Cancelar pedido de envio parcial
              </Button>
            )}
          </div>
        ))}

        {emFase && envios.isSuccess && (
          <Dialog open={aberto} onOpenChange={abrir}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" disabled={temPendente}>
                Pedir envio parcial
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Pedir envio parcial</DialogTitle>
                <DialogDescription>
                  Informe o que precisa sair antes. Nada é despachado até o Coordenador
                  Comercial autorizar.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                {itens.map(i => (
                  <div key={i.id} className="flex items-center justify-between gap-3">
                    <Label htmlFor={`parcial-${i.id}`} className="flex-1">
                      {i.product_name}
                      <span className="block text-xs text-muted-foreground">
                        saldo para enviar: {saldo[i.id]}
                      </span>
                    </Label>
                    <Input
                      id={`parcial-${i.id}`}
                      className="w-24"
                      type="number"
                      min={0}
                      max={saldo[i.id]}
                      step={1}
                      disabled={(saldo[i.id] ?? 0) <= 0}
                      value={quantidades[i.id] ?? ''}
                      onChange={e =>
                        setQuantidades(q => ({ ...q, [i.id]: e.target.value }))
                      }
                    />
                  </div>
                ))}
                {!quantidadesOk && (
                  <p role="alert" className="text-xs text-destructive">
                    Use números inteiros, até o saldo de cada item.
                  </p>
                )}
                <div className="space-y-1">
                  <Label htmlFor="motivo-parcial">Por que precisa ser parcial</Label>
                  <Textarea
                    id="motivo-parcial"
                    rows={3}
                    value={motivo}
                    onChange={e => setMotivo(e.target.value)}
                  />
                </div>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="faturar-parcial"
                    checked={faturarParcial}
                    onCheckedChange={v => setFaturarParcial(v === true)}
                  />
                  <Label htmlFor="faturar-parcial">
                    Faturar parcial
                    <span className="block text-xs text-muted-foreground">
                      Obrigatório para mandar só uma parte do pedido.
                    </span>
                  </Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setAberto(false)}>
                  Voltar
                </Button>
                <Button
                  disabled={!podeEnviar}
                  onClick={() =>
                    solicitar.mutate(
                      { orderId: pedidoId, itens: escolhidos, motivo, faturarParcial },
                      { onSuccess: () => setAberto(false) }
                    )
                  }
                >
                  Enviar para autorização
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        {!emFase && (
          <p className="text-xs text-muted-foreground">
            Só pedido formalizado e ainda não despachado aceita envio parcial.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
