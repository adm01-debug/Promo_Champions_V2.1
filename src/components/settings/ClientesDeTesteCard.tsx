import { useMemo, useState } from 'react';
import { UserCheck } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  avisoDePedidosSemEnvio,
  contar,
  useMarcaDeTeste,
  type ClienteDeTeste,
  type CorrecaoDeMarca,
  type EfeitoDaCorrecao,
} from '@/hooks/admin/useMarcaDeTeste';
import { formatBRL } from '@/lib/money';

const POR_VEZ = 10;
const MOTIVO_MINIMO = 10;

interface Pedido {
  clientId: string;
  nome: string;
  deTeste: boolean;
  avisos: string[];
}

const avisosDoCliente = (c: ClienteDeTeste) =>
  [
    `${contar(c.vendas, 'venda', 'vendas')}, ${contar(c.pedidos, 'pedido', 'pedidos')} e ${contar(c.orcamentos, 'orçamento', 'orçamentos')} passam a contar nas telas e nas metas.`,
    c.comissoes > 0 &&
      `${contar(c.comissoes, 'comissão bloqueada volta', 'comissões bloqueadas voltam')} para a fila de aprovação: ${formatBRL(c.valor_comissoes)}.`,
    c.vendas_sem_comissao > 0 &&
      `${contar(c.vendas_sem_comissao, 'venda ganha passa', 'vendas ganhas passam')} a ter comissão.`,
    c.vendas > 0 && 'Aposta em andamento conta essas vendas na hora.',
    c.continuam_de_teste > 0 &&
      `${contar(c.continuam_de_teste, 'registro continua', 'registros continuam')} de teste, porque o vendedor é uma conta de teste.`,
  ].filter((a): a is string => Boolean(a));

const contem = (c: ClienteDeTeste, busca: string) =>
  [c.nome, c.empresa, c.email, c.cnpj].some(t => t?.toLowerCase().includes(busca));

/** Cliente de verdade marcado como teste por engano: o administrador corrige aqui, com motivo. */
export function ClientesDeTesteCard() {
  const { podeCorrigir, clientes, historico, definir } = useMarcaDeTeste();
  const [busca, setBusca] = useState('');
  const [quantos, setQuantos] = useState(POR_VEZ);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [motivo, setMotivo] = useState('');

  const achados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (clientes.data ?? []).filter(c => !termo || contem(c, termo));
  }, [clientes.data, busca]);

  if (!podeCorrigir) return null;

  const abrir = (p: Pedido) => {
    setMotivo('');
    setPedido(p);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCheck className="h-5 w-5" aria-hidden="true" />
          Clientes marcados como teste
        </CardTitle>
        <CardDescription>
          Ficam fora das telas, das metas e das comissões. Se um deles é cliente de
          verdade, tire a marca aqui.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {clientes.isError ? (
          <Falha oQue="os clientes" tentar={() => void clientes.refetch()} />
        ) : clientes.isLoading ? (
          <div className="space-y-2" role="status" aria-label="Carregando clientes">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : !clientes.data?.length ? (
          <p className="text-sm text-muted-foreground">
            Nenhum cliente está marcado como teste.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="busca-cliente-de-teste">
                Procurar por nome, e-mail ou CNPJ
              </Label>
              <Input
                id="busca-cliente-de-teste"
                value={busca}
                onChange={e => {
                  setBusca(e.target.value);
                  setQuantos(POR_VEZ);
                }}
              />
            </div>
            <p className="text-sm text-muted-foreground" role="status">
              {contar(achados.length, 'cliente', 'clientes')}
            </p>
            <ul className="divide-y rounded-md border">
              {achados.slice(0, quantos).map(c => (
                <li
                  key={c.client_id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{c.nome}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {c.email || 'sem e-mail'} · {c.cnpj ? `CNPJ ${c.cnpj}` : 'sem CNPJ'}
                    </p>
                    {c.comissoes > 0 && (
                      <p className="text-sm">
                        Comissão bloqueada: {formatBRL(c.valor_comissoes)}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Tirar a marca de teste de ${c.nome}`}
                    onClick={() =>
                      abrir({
                        clientId: c.client_id,
                        nome: c.nome,
                        deTeste: false,
                        avisos: avisosDoCliente(c),
                      })
                    }
                  >
                    É cliente de verdade
                  </Button>
                </li>
              ))}
            </ul>
            {achados.length > quantos && (
              <Button variant="ghost" onClick={() => setQuantos(q => q + POR_VEZ)}>
                Mostrar mais
              </Button>
            )}
          </div>
        )}

        <section className="space-y-3" aria-labelledby="titulo-correcoes">
          <h3 id="titulo-correcoes" className="text-sm font-semibold">
            Correções feitas
          </h3>
          {historico.isError ? (
            <Falha oQue="o histórico" tentar={() => void historico.refetch()} />
          ) : historico.isLoading ? (
            <Skeleton className="h-14 w-full" />
          ) : !historico.data?.length ? (
            <p className="text-sm text-muted-foreground">Nenhuma até agora.</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {historico.data.map(h => (
                <Correcao key={h.id} correcao={h} devolver={abrir} />
              ))}
            </ul>
          )}
        </section>
      </CardContent>

      <Dialog open={pedido !== null} onOpenChange={aberto => !aberto && setPedido(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pedido?.deTeste ? 'Devolver a marca de teste?' : 'Tirar a marca de teste?'}
            </DialogTitle>
            <DialogDescription>{pedido?.nome}</DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {pedido?.avisos.map(a => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <div className="space-y-1">
            <Label htmlFor="motivo-da-correcao">Motivo</Label>
            <Textarea
              id="motivo-da-correcao"
              value={motivo}
              maxLength={500}
              rows={3}
              placeholder="Como você confirmou"
              onChange={e => setMotivo(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Fica registrado com o seu nome. Pelo menos {MOTIVO_MINIMO} letras.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPedido(null)}>
              Voltar
            </Button>
            <Button
              disabled={motivo.trim().length < MOTIVO_MINIMO || definir.isPending}
              onClick={() =>
                pedido &&
                definir.mutate(
                  { clientId: pedido.clientId, deTeste: pedido.deTeste, motivo },
                  { onSuccess: () => setPedido(null) }
                )
              }
            >
              {definir.isPending
                ? 'Gravando…'
                : pedido?.deTeste
                  ? 'Devolver a marca'
                  : 'Tirar a marca'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Falha({ oQue, tentar }: { oQue: string; tentar: () => void }) {
  return (
    <div className="flex items-center gap-3 text-sm" role="alert">
      <span>Não foi possível carregar {oQue}.</span>
      <Button size="sm" variant="outline" onClick={tentar}>
        Tentar de novo
      </Button>
    </div>
  );
}

function Correcao({
  correcao: h,
  devolver,
}: {
  correcao: CorrecaoDeMarca;
  devolver: (p: Pedido) => void;
}) {
  const efeito = h.efeito as unknown as EfeitoDaCorrecao;
  const comissoes = efeito.comissoes + efeito.comissoes_novas;
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-3 text-sm">
      <div className="min-w-0 space-y-1">
        <p className="font-medium">
          {h.nome}: {h.de_teste ? 'marca devolvida' : 'marca tirada'}
        </p>
        <p className="text-muted-foreground">
          {h.feito_por}, {new Date(h.feito_em).toLocaleString('pt-BR')}
        </p>
        <p className="break-words">Motivo: {h.motivo}</p>
        {comissoes > 0 && (
          <p>
            {contar(comissoes, 'comissão', 'comissões')}{' '}
            {h.de_teste ? 'de novo com bloqueio' : 'na fila de aprovação'}:{' '}
            {formatBRL(efeito.valor_comissoes)}
          </p>
        )}
        {efeito.pedidos_sem_envio > 0 && (
          <p>{avisoDePedidosSemEnvio(efeito.pedidos_sem_envio)}</p>
        )}
      </div>
      {h.pode_devolver && (
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Devolver a marca de teste de ${h.nome}`}
          onClick={() =>
            devolver({
              clientId: h.client_id,
              nome: h.nome,
              deTeste: true,
              avisos: [
                'As vendas, os pedidos e os orçamentos dele saem das telas e das metas.',
                'As comissões dele voltam a ficar bloqueadas.',
                'Os pontos de aposta ganhos nesse meio-tempo ficam.',
              ],
            })
          }
        >
          Devolver a marca
        </Button>
      )}
    </li>
  );
}
