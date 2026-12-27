import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FilePenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { AlteracaoPedidoResumo } from '@/components/orders/AlteracaoPedidoResumo';
import { CancelamentoResumo } from '@/components/orders/CancelamentoResumo';
import { DirecaoCard } from '@/components/orders/DirecaoCard';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useCancelamentos } from '@/hooks/orders/useCancelamentoPedido';
import {
  AREAS,
  ROTULO_AREA,
  useAlteracoesPedido,
  useAprovadoresDeAlteracao,
  useDefinirAprovador,
  type AprovadorDeAlteracao,
  type AreaAprovadora,
} from '@/hooks/orders/useAlteracaoPedido';

function AreaDeAprovacao({
  area,
  pessoas,
}: {
  area: AreaAprovadora;
  pessoas: AprovadorDeAlteracao[];
}) {
  const [email, setEmail] = useState('');
  const definir = useDefinirAprovador();
  const alguemAprova = pessoas.some(p => p.user_id);

  return (
    <div className="space-y-2 rounded-md border p-3 text-sm">
      <p className="font-medium">{ROTULO_AREA[area]}</p>
      {!alguemAprova && (
        <p className="text-status-warning">
          {area === 'comercial'
            ? 'Ninguém cadastrado: decide quem tem o papel de Coordenador Comercial.'
            : pessoas.length > 0
              ? 'À espera da conta: até ela chegar, as alterações param aqui.'
              : 'Ninguém cadastrado: as alterações param aqui.'}
        </p>
      )}
      {pessoas.map(p => (
        <div key={p.email} className="flex items-center justify-between gap-2">
          <span className="break-all">
            {p.nome ? `${p.nome} (${p.email})` : p.email}
            {!p.user_id && (
              <span className="text-muted-foreground"> · ainda sem conta</span>
            )}
          </span>
          <Button
            size="sm"
            variant="ghost"
            disabled={definir.isPending}
            onClick={() => definir.mutate({ area, email: p.email, ativo: false })}
          >
            Tirar
          </Button>
        </div>
      ))}
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Label htmlFor={`aprovador-${area}`}>E-mail de quem aprova</Label>
          <Input
            id={`aprovador-${area}`}
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>
        <Button
          size="sm"
          disabled={!email.includes('@') || definir.isPending}
          onClick={() =>
            definir.mutate(
              { area, email, ativo: true },
              { onSuccess: () => setEmail('') }
            )
          }
        >
          Incluir
        </Button>
      </div>
    </div>
  );
}

function CadastroDeAprovadores() {
  const aprovadores = useAprovadoresDeAlteracao(true);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Quem aprova</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {aprovadores.isLoading && <Skeleton className="h-24 w-full" />}
        {aprovadores.isError && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os aprovadores.
          </p>
        )}
        {aprovadores.data && (
          <div className="grid gap-3 md:grid-cols-2">
            {AREAS.map(area => (
              <AreaDeAprovacao
                key={area}
                area={area}
                pessoas={aprovadores.data.filter(p => p.area === area)}
              />
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Cada aprovação é de uma pessoa diferente, e quem pede a alteração não aprova.
          Pode cadastrar quem ainda não tem conta: a pessoa passa a aprovar sozinha quando
          entrar com esse e-mail.
        </p>
      </CardContent>
    </Card>
  );
}

function CancelamentosAbertos() {
  const cancelamentos = useCancelamentos();
  if (cancelamentos.isLoading) return <Skeleton className="h-24 w-full" />;
  if (cancelamentos.isError) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p className="text-destructive">Não foi possível carregar os cancelamentos.</p>
        <Button size="sm" variant="outline" onClick={() => void cancelamentos.refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  if (!cancelamentos.data?.length) return null;
  return (
    <section className="space-y-3" aria-labelledby="titulo-cancelamentos">
      <h2 id="titulo-cancelamentos" className="text-lg font-semibold">
        Cancelamentos em andamento
      </h2>
      {cancelamentos.data.map(c => (
        <Card key={c.id}>
          <CardHeader>
            <CardTitle className="text-base">Pedido {c.numero}</CardTitle>
          </CardHeader>
          <CardContent>
            <CancelamentoResumo cancelamento={c} />
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

export default function AlteracoesDePedido() {
  const { isAdmin } = useUserRoles();
  const alteracoes = useAlteracoesPedido();

  return (
    <div className="space-y-6 p-6">
      <Helmet>
        <title>Alterações de pedido | Promo Champions</title>
      </Helmet>
      <header className="flex items-center gap-3">
        <FilePenLine className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Alterações de pedido</h1>
          <p className="text-sm text-muted-foreground">
            Pedido formalizado só muda com quatro aprovações internas e nova aprovação do
            cliente por e-mail. Cancelamento passa pela gestão ou, com o material já
            comprado, pela direção.
          </p>
        </div>
      </header>

      <CancelamentosAbertos />

      {alteracoes.isLoading && <Skeleton className="h-40 w-full" />}
      {alteracoes.isError && (
        <div role="alert" className="space-y-2 text-sm">
          <p className="text-destructive">Não foi possível carregar as alterações.</p>
          <Button size="sm" variant="outline" onClick={() => alteracoes.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}
      {alteracoes.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhuma alteração de pedido.</p>
      )}
      {alteracoes.data?.map(a => (
        <Card key={a.id}>
          <CardHeader>
            <CardTitle className="text-base">
              Pedido {a.numero} · {a.cliente ?? 'cliente não informado'}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Vendedor: {a.vendedor ?? 'não informado'}
            </p>
          </CardHeader>
          <CardContent>
            <AlteracaoPedidoResumo alteracao={a} />
          </CardContent>
        </Card>
      ))}

      {isAdmin && <CadastroDeAprovadores />}
      {isAdmin && <DirecaoCard />}
    </div>
  );
}
