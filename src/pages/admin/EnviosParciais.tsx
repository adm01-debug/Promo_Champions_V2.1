import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { PackageOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  STATUS_ENVIO_PARCIAL,
  useDecidirEnvioParcial,
  useFilaEnvioParcial,
  type EnvioParcialNaFila,
} from '@/hooks/orders/useEnvioParcial';

function Linha({ envio }: { envio: EnvioParcialNaFila }) {
  const [observacao, setObservacao] = useState('');
  const decidir = useDecidirEnvioParcial();
  const status = STATUS_ENVIO_PARCIAL[envio.status];

  return (
    <Card>
      <CardContent className="space-y-3 pt-6 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-medium">Pedido {envio.numero}</p>
            <p className="text-muted-foreground">
              {envio.cliente ?? 'Cliente não informado'} · vendedor{' '}
              {envio.vendedor ?? 'não informado'} ·{' '}
              {new Date(envio.solicitado_em).toLocaleString('pt-BR')}
            </p>
          </div>
          <Badge variant={status.tom}>{status.rotulo}</Badge>
        </div>
        <ul>
          {envio.itens.map(i => (
            <li key={i.item_id}>
              {i.quantidade} × {i.produto}
            </li>
          ))}
        </ul>
        <p>
          <span className="text-muted-foreground">Motivo: </span>
          {envio.motivo}
        </p>
        {envio.observacao && (
          <p>
            <span className="text-muted-foreground">Resposta: </span>
            {envio.observacao}
          </p>
        )}
        {envio.status === 'pendente' && envio.pedi_eu && (
          <p className="text-xs text-muted-foreground">
            Você pediu este envio parcial: outra pessoa precisa decidir.
          </p>
        )}
        {envio.status === 'pendente' && !envio.pedi_eu && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[220px] flex-1">
              <Label htmlFor={`obs-${envio.id}`}>
                Observação (obrigatória para recusar)
              </Label>
              <Input
                id={`obs-${envio.id}`}
                value={observacao}
                onChange={e => setObservacao(e.target.value)}
              />
            </div>
            <Button
              disabled={decidir.isPending}
              onClick={() =>
                decidir.mutate({ id: envio.id, autorizar: true, observacao })
              }
            >
              Autorizar
            </Button>
            <Button
              variant="outline"
              disabled={decidir.isPending || !observacao.trim()}
              onClick={() =>
                decidir.mutate({ id: envio.id, autorizar: false, observacao })
              }
            >
              Recusar
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function EnviosParciais() {
  const fila = useFilaEnvioParcial();

  return (
    <div className="space-y-6 p-6">
      <Helmet>
        <title>Envios parciais | Promo Champions</title>
      </Helmet>
      <header className="flex items-center gap-3">
        <PackageOpen className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Envios parciais</h1>
          <p className="text-sm text-muted-foreground">
            O vendedor pede; o Coordenador Comercial autoriza antes do despacho.
          </p>
        </div>
      </header>
      {fila.isLoading && <Skeleton className="h-40 w-full" />}
      {fila.isError && (
        <div role="alert" className="space-y-2 text-sm">
          <p className="text-destructive">Não foi possível carregar a fila.</p>
          <Button size="sm" variant="outline" onClick={() => fila.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}
      {fila.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum envio parcial pedido.</p>
      )}
      {fila.data?.map(e => (
        <Linha key={e.id} envio={e} />
      ))}
    </div>
  );
}
