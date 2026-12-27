import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useDefinirDirecao, useDirecao } from '@/hooks/orders/useCancelamentoPedido';

/** Quem decide o cancelamento quando o material já foi comprado. Só o administrador cadastra. */
export function DirecaoCard() {
  const [email, setEmail] = useState('');
  const direcao = useDirecao(true);
  const definir = useDefinirDirecao();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Direção</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Decide o cancelamento de pedido com material já comprado, ou sem resposta de
          Compras. Uma pessoa basta, e quem pediu não decide.
        </p>
        {direcao.isLoading && <Skeleton className="h-10 w-full" />}
        {direcao.isError && (
          <p role="alert" className="text-destructive">
            Não foi possível carregar a direção.
          </p>
        )}
        {direcao.data && !direcao.data.some(p => p.tem_conta) && (
          <p className="text-status-warning">
            Ninguém da direção tem conta: esses cancelamentos param aqui.
          </p>
        )}
        {direcao.data?.map(p => (
          <div key={p.email} className="flex items-center justify-between gap-2">
            <span className="break-all">
              {p.nome ? `${p.nome} (${p.email})` : p.email}
              {!p.tem_conta && (
                <span className="text-muted-foreground"> · ainda sem conta</span>
              )}
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Tirar ${p.email} da direção`}
              disabled={definir.isPending}
              onClick={() => definir.mutate({ email: p.email, ativo: false })}
            >
              Tirar
            </Button>
          </div>
        ))}
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Label htmlFor="email-da-direcao">E-mail de quem é da direção</Label>
            <Input
              id="email-da-direcao"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={!email.includes('@') || definir.isPending}
            onClick={() =>
              definir.mutate({ email, ativo: true }, { onSuccess: () => setEmail('') })
            }
          >
            Incluir
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
