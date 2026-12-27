import { useState } from 'react';
import { Ban } from 'lucide-react';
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
import {
  cancelamentoAberto,
  useCancelamentos,
  usePedirCancelamento,
} from '@/hooks/orders/useCancelamentoPedido';
import type { OrderStatus } from './orderHelpers';
import { CancelamentoResumo } from './CancelamentoResumo';

const CANCELAVEIS: OrderStatus[] = ['pending', 'confirmed', 'preparing'];

/** Pedido não se cancela mudando a situação: pede-se, e quem decide depende de o material ter sido comprado. */
export function CancelamentoPedidoCard({
  pedidoId,
  situacao,
}: {
  pedidoId: string;
  situacao: OrderStatus;
}) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const lista = useCancelamentos(pedidoId);
  const pedir = usePedirCancelamento();

  const podePedir =
    CANCELAVEIS.includes(situacao) &&
    !!lista.data &&
    !lista.data.some(cancelamentoAberto);
  if (!lista.isLoading && !lista.isError && !podePedir && !lista.data?.length)
    return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ban className="h-4 w-4" aria-hidden="true" />
          Cancelamento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {lista.isLoading && <Skeleton className="h-10 w-full" />}
        {lista.isError && (
          <div role="alert" className="space-y-2 text-sm">
            <p className="text-destructive">
              Não foi possível carregar o cancelamento deste pedido.
            </p>
            <Button size="sm" variant="outline" onClick={() => void lista.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {lista.data?.map(c => (
          <CancelamentoResumo key={c.id} cancelamento={c} />
        ))}
        {podePedir && (
          <Dialog
            open={aberto}
            onOpenChange={a => {
              setAberto(a);
              if (a) {
                setMotivo('');
                setMensagem('');
              }
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                Pedir cancelamento
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Pedir o cancelamento do pedido</DialogTitle>
                <DialogDescription>
                  O pedido continua valendo até a decisão. Se o material ainda não foi
                  comprado, o sinal volta inteiro. Se já foi, vira crédito do cliente.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="cancelamento-motivo">Por que cancelar</Label>
                  <Input
                    id="cancelamento-motivo"
                    value={motivo}
                    maxLength={1000}
                    onChange={e => setMotivo(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cancelamento-mensagem">O que o cliente escreveu</Label>
                  <Textarea
                    id="cancelamento-mensagem"
                    value={mensagem}
                    maxLength={2000}
                    rows={4}
                    onChange={e => setMensagem(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAberto(false)}>
                  Voltar
                </Button>
                <Button
                  variant="destructive"
                  disabled={
                    motivo.trim().length < 5 ||
                    mensagem.trim().length < 3 ||
                    pedir.isPending
                  }
                  onClick={() =>
                    pedir.mutate(
                      { orderId: pedidoId, motivo, mensagem },
                      { onSuccess: () => setAberto(false) }
                    )
                  }
                >
                  {pedir.isPending ? 'Enviando…' : 'Pedir cancelamento'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}
