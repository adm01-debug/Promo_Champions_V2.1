import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// domain-boundary-ok: a nova aprovação do cliente é a mesma prova anexada ao orçamento.
import { RegistrarAprovacaoDialog } from '@/components/quotes/RegistrarAprovacaoDialog';
import { formatBRL } from '@/lib/money';
import {
  AREAS,
  ROTULO_AREA,
  STATUS_ALTERACAO,
  useCancelarAlteracao,
  useConfirmarClienteNaAlteracao,
  useDecidirAlteracao,
  type AlteracaoPedido,
} from '@/hooks/orders/useAlteracaoPedido';

const brl = (v: number) => formatBRL(v, { decimals: 2 });
/** 'AAAA-MM-DD' em dd/mm/aaaa sem passar por Date, que volta um dia no Brasil. */
const dataBR = (iso: string | null) =>
  iso ? iso.split('-').reverse().join('/') : 'sem prazo';

function Mudancas({ a }: { a: AlteracaoPedido }) {
  return (
    <ul className="space-y-1">
      {a.itens.map(i => (
        <li key={i.item_id}>
          <span className="font-medium">{i.produto}</span>:{' '}
          {i.para.quantidade === 0
            ? `retirado (eram ${i.de.quantidade} × ${brl(i.de.preco)})`
            : `${i.de.quantidade} × ${brl(i.de.preco)} → ${i.para.quantidade} × ${brl(i.para.preco)}`}
        </li>
      ))}
      {a.prazo_novo && (
        <li>
          <span className="font-medium">Prazo</span>: {dataBR(a.prazo_anterior)} →{' '}
          {dataBR(a.prazo_novo)}
        </li>
      )}
      {a.outras_mudancas && (
        <li className="whitespace-pre-wrap">
          <span className="font-medium">Outras mudanças</span>: {a.outras_mudancas}
        </li>
      )}
      <li>
        <span className="font-medium">Total do pedido</span>:{' '}
        {a.valor_anterior === a.valor_novo
          ? `${brl(a.valor_novo)} (não muda)`
          : `${brl(a.valor_anterior)} → ${brl(a.valor_novo)}`}
      </li>
    </ul>
  );
}

function Aprovacoes({ a }: { a: AlteracaoPedido }) {
  return (
    <ul className="space-y-1" aria-label="Aprovações internas">
      {AREAS.map(area => {
        const d = a.decisoes.find(x => x.area === area);
        return (
          <li key={area} className="flex flex-wrap items-center gap-2">
            <Badge variant={!d ? 'outline' : d.aprovou ? 'default' : 'destructive'}>
              {!d ? 'Pendente' : d.aprovou ? 'Aprovou' : 'Recusou'}
            </Badge>
            <span>{ROTULO_AREA[area]}</span>
            {d?.observacao && (
              <span className="text-muted-foreground">— {d.observacao}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Uma alteração de pedido, com as ações que a pessoa logada pode tomar nela. */
export function AlteracaoPedidoResumo({ alteracao: a }: { alteracao: AlteracaoPedido }) {
  const [observacao, setObservacao] = useState('');
  const decidir = useDecidirAlteracao();
  const cancelar = useCancelarAlteracao();
  const confirmar = useConfirmarClienteNaAlteracao();
  const status = STATUS_ALTERACAO[a.status];

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Pedida em {new Date(a.solicitado_em).toLocaleString('pt-BR')} · {a.motivo}
        </p>
        <Badge variant={status.tom}>{status.rotulo}</Badge>
      </div>
      <Mudancas a={a} />
      <Aprovacoes a={a} />
      {a.status === 'em_aprovacao' && a.prazo_em && (
        <p
          className={
            a.atrasada ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
          }
        >
          {a.atrasada ? 'Fora do prazo: era para decidir até ' : 'Decidir até '}
          {new Date(a.prazo_em).toLocaleString('pt-BR')}
        </p>
      )}

      {a.areas_para_decidir.length > 0 && (
        <div className="space-y-2 rounded-md border p-3">
          <Label htmlFor={`obs-alteracao-${a.id}`}>
            Observação (obrigatória para recusar)
          </Label>
          <Input
            id={`obs-alteracao-${a.id}`}
            value={observacao}
            onChange={e => setObservacao(e.target.value)}
          />
          {a.areas_para_decidir.map(area => (
            <div key={area} className="flex flex-wrap items-center gap-2">
              <span className="flex-1">Decidir como {ROTULO_AREA[area]}</span>
              <Button
                size="sm"
                disabled={decidir.isPending}
                onClick={() =>
                  decidir.mutate({ id: a.id, area, aprovar: true, observacao })
                }
              >
                Aprovar
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={decidir.isPending || !observacao.trim()}
                onClick={() =>
                  decidir.mutate({ id: a.id, area, aprovar: false, observacao })
                }
              >
                Recusar
              </Button>
            </div>
          ))}
        </div>
      )}

      {a.status === 'aguardando_cliente' && (
        <p className="text-xs text-muted-foreground">
          Envie a mudança ao cliente pelo seu e-mail. O pedido só muda quando a resposta
          dele, posterior às aprovações internas, for anexada aqui.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {a.posso_confirmar && (
          <RegistrarAprovacaoDialog
            quoteId={a.quote_id}
            titulo={`Alteração do pedido ${a.numero}`}
            confirmacao={{
              rotulo: 'Registrar novo e-mail do cliente',
              pendente: confirmar.isPending,
              onConfirmar: (provaId, fechar) =>
                confirmar.mutate({ id: a.id, provaId }, { onSuccess: fechar }),
            }}
          />
        )}
        {a.posso_cancelar && (
          <Button
            size="sm"
            variant="ghost"
            disabled={cancelar.isPending}
            onClick={() => cancelar.mutate({ id: a.id })}
          >
            Cancelar alteração
          </Button>
        )}
      </div>
    </div>
  );
}
