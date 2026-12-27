import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useDecidirCancelamento,
  useDesistirCancelamento,
  useResponderCompra,
  type CancelamentoPedido,
} from '@/hooks/orders/useCancelamentoPedido';
import { formatDateTime } from './orderHelpers';

const SITUACAO: Record<CancelamentoPedido['status'], string> = {
  aguardando_compras: 'Compras vai dizer se o material foi comprado',
  aguardando_decisao: 'Aguardando decisão',
  aprovado: 'Cancelado',
  recusado: 'Recusado: o pedido continua',
  desistido: 'Retirado por quem pediu',
};

function oSinal(c: CancelamentoPedido): string {
  if (c.material_comprado === 'sim') {
    return 'Material já comprado: a direção decide, e o sinal vira crédito do cliente.';
  }
  if (c.material_comprado === 'nao') {
    return 'Material ainda não comprado: a gestão comercial decide, e o sinal volta inteiro.';
  }
  return 'Se o material foi comprado, a direção decide e o sinal vira crédito. Se não, a gestão decide e o sinal volta inteiro.';
}

/** Um cancelamento, com só os botões que o banco diz que esta pessoa pode usar. */
export function CancelamentoResumo({
  cancelamento: c,
}: {
  cancelamento: CancelamentoPedido;
}) {
  const [observacao, setObservacao] = useState('');
  const responder = useResponderCompra();
  const decidir = useDecidirCancelamento();
  const desistir = useDesistirCancelamento();
  const ocupado = responder.isPending || decidir.isPending || desistir.isPending;
  const age = c.posso_responder_compra || c.posso_decidir;

  return (
    <div className="space-y-3 text-sm">
      <Badge variant={c.status === 'aprovado' ? 'destructive' : 'outline'}>
        {SITUACAO[c.status]}
      </Badge>
      <p>
        <span className="font-medium">Motivo</span>: {c.motivo}
      </p>
      <p className="whitespace-pre-wrap">
        <span className="font-medium">O cliente escreveu</span>: {c.mensagem_cliente}
      </p>
      <p className="text-muted-foreground">
        Pedido por {c.solicitado_por ?? 'conta removida'} em{' '}
        {formatDateTime(c.solicitado_em)}
      </p>
      {c.status !== 'recusado' && c.status !== 'desistido' && <p>{oSinal(c)}</p>}
      {c.material_observacao && (
        <p className="text-muted-foreground">Compras: {c.material_observacao}</p>
      )}
      {c.decidido_em && (
        <p className="text-muted-foreground">
          {c.decidido_por ?? 'Conta removida'}, {formatDateTime(c.decidido_em)}
          {c.observacao ? `: ${c.observacao}` : ''}
        </p>
      )}

      {age && (
        <div className="space-y-1">
          <Label htmlFor={`cancelamento-obs-${c.id}`}>
            {c.posso_decidir ? 'Observação (obrigatória para recusar)' : 'Observação'}
          </Label>
          <Input
            id={`cancelamento-obs-${c.id}`}
            value={observacao}
            maxLength={1000}
            onChange={e => setObservacao(e.target.value)}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {c.posso_responder_compra && (
          <>
            <Button
              size="sm"
              disabled={ocupado}
              onClick={() => responder.mutate({ id: c.id, comprado: true, observacao })}
            >
              Material já comprado
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={ocupado}
              onClick={() => responder.mutate({ id: c.id, comprado: false, observacao })}
            >
              Ainda não comprado
            </Button>
          </>
        )}
        {c.posso_decidir && (
          <>
            <Button
              size="sm"
              variant="destructive"
              disabled={ocupado}
              onClick={() => decidir.mutate({ id: c.id, aprovar: true, observacao })}
            >
              Aprovar: cancela o pedido
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={ocupado || !observacao.trim()}
              onClick={() => decidir.mutate({ id: c.id, aprovar: false, observacao })}
            >
              Recusar
            </Button>
          </>
        )}
        {c.posso_desistir && (
          <Button
            size="sm"
            variant="ghost"
            disabled={ocupado}
            onClick={() => desistir.mutate({ id: c.id })}
          >
            Retirar o pedido de cancelamento
          </Button>
        )}
      </div>
    </div>
  );
}
