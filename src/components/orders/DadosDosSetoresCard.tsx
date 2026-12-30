import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { DadosDosSetoresForm } from '@/components/orders/DadosDosSetoresForm';
import {
  FALTAS,
  TIPOS_DE_PEDIDO,
  usePedidoSetores,
} from '@/hooks/orders/usePedidoSetores';

/** O que Compras, Financeiro, Arte e Logística recebem do pedido, e o que ainda falta. */
export function DadosDosSetoresCard({ pedidoId }: { pedidoId: string }) {
  const [aberto, setAberto] = useState(false);
  const { data, isLoading, isError, refetch } = usePedidoSetores(pedidoId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            Dados para os setores
          </span>
          {data && <Situacao enviado={!!data.enviado_em} faltas={data.faltas.length} />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading && <Skeleton className="h-10 w-full" />}
        {isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar os dados deste pedido.
            </p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {data?.enviado_em && (
          <p className="text-muted-foreground">
            Enviado a Compras, Financeiro, Arte e Logística em{' '}
            {new Date(data.enviado_em).toLocaleString('pt-BR')}. Para mudar, use a
            alteração de pedido.
          </p>
        )}
        {data && !data.enviado_em && data.faltas.length > 0 && (
          <div>
            <p>
              {data.formalizado
                ? 'O pedido ainda não chegou aos outros setores. Falta:'
                : 'Antes de formalizar, falta:'}
            </p>
            <ul className="list-disc pl-5 text-muted-foreground">
              {data.faltas.map(f => (
                <li key={f}>{FALTAS[f] ?? f}</li>
              ))}
            </ul>
          </div>
        )}
        {data && !data.enviado_em && data.faltas.length === 0 && (
          <p className="text-muted-foreground">
            Está tudo aqui. O envio aos setores acontece quando o pedido é confirmado.
          </p>
        )}
        {data && (
          <p className="text-xs text-muted-foreground">
            Tipo: {TIPOS_DE_PEDIDO[data.tipo] ?? data.tipo} | Evento:{' '}
            {data.data_evento
              ? data.data_evento.split('-').reverse().join('/')
              : data.sem_evento
                ? 'sem evento'
                : 'data pendente'}{' '}
            | Entregas: {data.entregas.length}
            {data.itens.some(i => i.pessoas.length > 0) && (
              <>
                {' '}
                | Kit com nome:{' '}
                {data.itens
                  .filter(i => i.pessoas.length > 0)
                  .map(i => `${i.pessoas.length} nome(s) em ${i.nome}`)
                  .join(' | ')}
              </>
            )}
          </p>
        )}
        {data && !data.enviado_em && !data.cancelado && (
          <Dialog open={aberto} onOpenChange={setAberto}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                Completar dados
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Dados para os setores</DialogTitle>
                <DialogDescription>
                  Preencha o que faltar. Com tudo certo e o pedido confirmado, ele segue
                  sozinho.
                </DialogDescription>
              </DialogHeader>
              <DadosDosSetoresForm
                pedidoId={pedidoId}
                dados={data}
                aoTerminar={() => setAberto(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}

function Situacao({ enviado, faltas }: { enviado: boolean; faltas: number }) {
  if (enviado) return <Badge>Enviado</Badge>;
  if (faltas === 0) return <Badge variant="outline">Completo</Badge>;
  return (
    <Badge variant="secondary">{faltas === 1 ? 'Falta 1' : `Faltam ${faltas}`}</Badge>
  );
}
