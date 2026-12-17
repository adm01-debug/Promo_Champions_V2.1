import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useExcecoesDoPedido,
  usePedirExcecaoDePrazo,
  type ExcecaoDePrazoDoPedido,
} from '@/hooks/comercial/usePedirExcecaoDePrazo';

const DECISAO_LABEL: Record<ExcecaoDePrazoDoPedido['decisao'], string> = {
  pendente: 'Aguardando a gestão comercial',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
};

const DECISAO_TOM: Record<
  ExcecaoDePrazoDoPedido['decisao'],
  'secondary' | 'default' | 'destructive'
> = {
  pendente: 'secondary',
  aprovada: 'default',
  recusada: 'destructive',
};

interface PedirExcecaoDePrazoProps {
  pedidoId: string;
  numeroDoPedido: string;
}

/**
 * Porta de entrada do pedido de exceção da política de prazo.
 *
 * O que entra aqui cai na fila de /politica-prazo, onde a gestão comercial
 * aprova ou recusa, e passa a contar no painel de pontualidade ao lado do
 * atraso por fornecedor.
 */
export function PedirExcecaoDePrazo({
  pedidoId,
  numeroDoPedido,
}: PedirExcecaoDePrazoProps) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const { data: excecoes, isError, refetch } = useExcecoesDoPedido(pedidoId);
  const pedir = usePedirExcecaoDePrazo();

  const lista = excecoes ?? [];
  const temPendente = lista.some(x => x.decisao === 'pendente');

  const enviar = () => {
    pedir.mutate(
      { pedidoId, motivo },
      {
        onSuccess: () => {
          setMotivo('');
          setAberto(false);
        },
      }
    );
  };

  const abrir = (valor: boolean) => {
    setAberto(valor);
    if (valor) setMotivo('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="h-4 w-4 text-primary" />
          Exceção de prazo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar os pedidos de exceção deste pedido.
            </p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {!isError && lista.length === 0 && (
          <p className="text-muted-foreground">
            Nenhuma exceção pedida para este pedido.
          </p>
        )}

        {!isError &&
          lista.map(x => (
            <div key={x.id} className="space-y-1 border-b pb-2 last:border-b-0">
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-wrap">{x.motivo}</p>
                <Badge variant={DECISAO_TOM[x.decisao]}>{DECISAO_LABEL[x.decisao]}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Pedida em {new Date(x.created_at).toLocaleString('pt-BR')}
                {x.decidido_em
                  ? ` · decidida em ${new Date(x.decidido_em).toLocaleString('pt-BR')}`
                  : ''}
              </p>
              {x.observacao && (
                <p className="text-xs text-muted-foreground">
                  Resposta da gestão: {x.observacao}
                </p>
              )}
            </div>
          ))}

        <Dialog open={aberto} onOpenChange={abrir}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" disabled={temPendente}>
              Pedir exceção de prazo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Pedir exceção de prazo</DialogTitle>
              <DialogDescription>
                O pedido #{numeroDoPedido} vai para a fila da gestão comercial, que aprova
                ou recusa. Nada muda no prazo enquanto não houver decisão.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="motivo-excecao-prazo">
                Por que este pedido precisa sair da política
              </Label>
              <Textarea
                id="motivo-excecao-prazo"
                rows={4}
                placeholder="Ex.: cliente aceitou receber em duas remessas; a primeira sai na data do evento."
                value={motivo}
                onChange={e => setMotivo(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setAberto(false)}>
                Cancelar
              </Button>
              <Button disabled={!motivo.trim() || pedir.isPending} onClick={enviar}>
                Enviar pedido
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {temPendente && (
          <p className="text-xs text-muted-foreground">
            Já existe um pedido aguardando decisão. Um novo só depois que este for
            respondido.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
