import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useDecidirCancelamento,
  useDesistirCancelamento,
  type CancelamentoPedido,
} from '@/hooks/orders/useCancelamentoPedido';
import { formatDateTime } from './orderHelpers';

const SITUACAO: Record<CancelamentoPedido['status'], string> = {
  aguardando_decisao: 'Aguardando decisão',
  aprovado: 'Cancelado',
  recusado: 'Recusado: o pedido continua',
  desistido: 'Retirado por quem pediu',
};

function oSinal(c: CancelamentoPedido): string {
  if (c.direto) return 'Ainda não estava confirmado nem pago: cancelado na hora.';
  if (c.material_comprado === 'nao') {
    return 'Material ainda não comprado: a gestão comercial decide, e o sinal volta inteiro.';
  }
  return c.material_comprado === 'sim'
    ? 'Material já comprado: a direção decide, e o sinal vira crédito do cliente.'
    : 'Compras não confirmou se o material foi comprado: a direção decide, e o sinal vira crédito do cliente.';
}

/** Um cancelamento, com só os botões que o banco diz que esta pessoa pode usar. */
export function CancelamentoResumo({
  cancelamento: c,
}: {
  cancelamento: CancelamentoPedido;
}) {
  const [observacao, setObservacao] = useState('');
  const decidir = useDecidirCancelamento();
  const desistir = useDesistirCancelamento();
  const ocupado = decidir.isPending || desistir.isPending;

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
      {c.decidido_em && (
        <p className="text-muted-foreground">
          {c.decidido_por ?? 'Conta removida'}, {formatDateTime(c.decidido_em)}
          {c.observacao ? `: ${c.observacao}` : ''}
        </p>
      )}

      {c.posso_decidir && (
        <div className="space-y-1">
          <Label htmlFor={`cancelamento-obs-${c.id}`}>
            Observação (obrigatória para recusar)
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
