import { useState } from 'react';
import { Camera, PackageCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { useAuth } from '@/contexts/AuthContext';
import type { OrderItemRow } from '@/hooks/orders/useOrder';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  STATUS_AMOSTRA,
  TIPO_AMOSTRA,
  useAmostrasDoPedido,
  useConcluirAmostra,
  useDecidirAmostra,
  useIniciarEnvioAmostra,
  useRegistrarAmostra,
  type TipoAmostra,
} from '@/hooks/orders/useAmostraOrcamento';

interface Props {
  pedidoId: string;
  statusDoPedido: string;
  itens: (OrderItemRow & { eh_frete?: boolean | null })[];
}

const formatarQuando = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR') : '';

/**
 * E463: amostra por foto e amostra enviada no orcamento. O vendedor registra,
 * o Diretor (gestao) aprova ou recusa com motivo; quem registrou nao decide a
 * propria amostra. Limites (10 unidades / 3 enderecos) sao aviso, nao bloqueio.
 */
export function AmostraOrcamentoCard({ pedidoId, statusDoPedido, itens: linhas }: Props) {
  // Frete e linha de valor, nao peca: nao entra na amostra.
  const itens = linhas.filter(i => !i.eh_frete);
  const { user } = useAuth();
  // Somente o Diretor decide: gerente nao aprova amostra (backend recusa so_Diretor).
  const { isAdmin } = useUserRoles();
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<TipoAmostra>('foto');
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [enderecos, setEnderecos] = useState('1');
  const [motivo, setMotivo] = useState('');
  const [recusando, setRecusando] = useState<string | null>(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const amostras = useAmostrasDoPedido(pedidoId);
  const registrar = useRegistrarAmostra();
  const decidir = useDecidirAmostra();
  const iniciar = useIniciarEnvioAmostra();
  const concluir = useConcluirAmostra();

  const lista = amostras.data ?? [];
  const encerrado = ['cancelled', 'canceled', 'archived'].includes(statusDoPedido);
  const nomeDoItem = (id: string) => itens.find(i => i.id === id)?.product_name ?? 'Item';

  const escolhidos = itens
    .map(i => ({ item_id: i.id, quantidade: Number(quantidades[i.id] || 0) }))
    .filter(i => i.quantidade !== 0);
  const quantidadesOk = escolhidos.every(
    i =>
      Number.isInteger(i.quantidade) &&
      i.quantidade > 0 &&
      i.quantidade <= (itens.find(x => x.id === i.item_id)?.quantity ?? 0)
  );
  const enderecosNum = Number(enderecos);
  const enderecosOk =
    Number.isInteger(enderecosNum) && enderecosNum >= 1 && enderecosNum <= 100;
  const podeRegistrar =
    escolhidos.length > 0 &&
    quantidadesOk &&
    enderecosOk &&
    motivo.trim().length >= 5 &&
    !registrar.isPending;

  const abrir = (valor: boolean) => {
    setAberto(valor);
    if (valor) {
      setTipo('foto');
      setQuantidades({});
      setEnderecos('1');
      setMotivo('');
    }
  };

  const fecharRecusa = (valor: boolean) => {
    if (!valor) {
      setRecusando(null);
      setMotivoRecusa('');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Camera className="h-4 w-4 text-primary" />
          Amostra do orcamento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {amostras.isLoading && <Skeleton className="h-10 w-full" />}
        {amostras.isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Nao foi possivel carregar as amostras deste orcamento.
            </p>
            <Button size="sm" variant="outline" onClick={() => amostras.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {amostras.isSuccess && lista.length === 0 && (
          <p className="text-muted-foreground">Nenhuma amostra registrada.</p>
        )}
        {lista.map(a => (
          <div key={a.id} className="space-y-1 border-b pb-2 last:border-b-0">
            <div className="flex items-start justify-between gap-2">
              <ul>
                {a.itens.map(i => (
                  <li key={i.item_id}>
                    {TIPO_AMOSTRA[a.tipo]} - {i.quantidade} x {nomeDoItem(i.item_id)}
                  </li>
                ))}
              </ul>
              <Badge variant={STATUS_AMOSTRA[a.status].tom}>
                {STATUS_AMOSTRA[a.status].rotulo}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {formatarQuando(a.solicitado_em)} - {a.motivo} ({a.enderecos}{' '}
              {a.enderecos === 1 ? 'endereco' : 'enderecos'})
            </p>
            {a.aviso_limite && <p className="text-xs text-amber-700">{a.aviso_limite}</p>}
            {a.aprovado_em && (
              <p className="text-xs text-muted-foreground">
                Aprovada em {formatarQuando(a.aprovado_em)}
              </p>
            )}
            {a.status === 'recusada' && (
              <p className="text-xs text-destructive">
                Recusada em {formatarQuando(a.recusado_em)}
                {a.motivo_recusa ? ` - ${a.motivo_recusa}` : ''}
              </p>
            )}
            {a.status !== 'recusada' && a.status !== 'aguardando_aprovacao' && (
              <p className="text-xs text-muted-foreground">
                {a.cobranca_status === 'pendente_regra'
                  ? 'Cobranca: pendente da regra do dono'
                  : a.cobranca_status === 'isenta'
                    ? 'Cobranca: isenta'
                    : 'Cobranca registrada'}
              </p>
            )}
            {a.status === 'aguardando_aprovacao' &&
              isAdmin &&
              a.solicitado_por !== user?.id &&
              !encerrado && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={decidir.isPending}
                    onClick={() => decidir.mutate({ id: a.id, aprovar: true })}
                  >
                    Aprovar amostra
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={decidir.isPending}
                    onClick={() => setRecusando(a.id)}
                  >
                    Recusar amostra
                  </Button>
                </div>
              )}
            {a.status === 'aprovada' && !encerrado && (
              <Button
                size="sm"
                disabled={iniciar.isPending}
                onClick={() => iniciar.mutate({ id: a.id })}
              >
                <PackageCheck className="mr-1 h-4 w-4" />
                Marcar como enviada
              </Button>
            )}
            {a.status === 'enviada' && !encerrado && (
              <Button
                size="sm"
                variant="outline"
                disabled={concluir.isPending}
                onClick={() => concluir.mutate({ id: a.id })}
              >
                Concluir amostra
              </Button>
            )}
          </div>
        ))}

        {encerrado ? (
          <p className="text-xs text-muted-foreground">
            Orcamento encerrado nao recebe amostra.
          </p>
        ) : amostras.isSuccess ? (
          <Dialog open={aberto} onOpenChange={abrir}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                Registrar amostra
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar amostra</DialogTitle>
                <DialogDescription>
                  A amostra so avanca depois da aprovacao do Diretor. Nada e cobrado nem
                  enviado aqui.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="amostra-tipo">Tipo da amostra</Label>
                  <select
                    id="amostra-tipo"
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={tipo}
                    onChange={e => setTipo(e.target.value as TipoAmostra)}
                  >
                    <option value="foto">Amostra por foto</option>
                    <option value="enviada">Amostra enviada</option>
                  </select>
                </div>
                {itens.map(i => (
                  <div key={i.id} className="flex items-center justify-between gap-3">
                    <Label htmlFor={`amostra-${i.id}`} className="flex-1">
                      {i.product_name}
                      <span className="block text-xs text-muted-foreground">
                        quantidade no orcamento: {i.quantity}
                      </span>
                    </Label>
                    <Input
                      id={`amostra-${i.id}`}
                      className="w-24"
                      type="number"
                      min={0}
                      max={i.quantity}
                      step={1}
                      value={quantidades[i.id] ?? ''}
                      onChange={e =>
                        setQuantidades(q => ({ ...q, [i.id]: e.target.value }))
                      }
                    />
                  </div>
                ))}
                {escolhidos.length > 0 && !quantidadesOk && (
                  <p role="alert" className="text-xs text-destructive">
                    Use numeros inteiros, ate a quantidade do orcamento.
                  </p>
                )}
                <div className="space-y-1">
                  <Label htmlFor="amostra-enderecos">Enderecos de coleta</Label>
                  <Input
                    id="amostra-enderecos"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={enderecos}
                    onChange={e => setEnderecos(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="amostra-motivo">Motivo da amostra</Label>
                  <Textarea
                    id="amostra-motivo"
                    rows={3}
                    value={motivo}
                    onChange={e => setMotivo(e.target.value)}
                  />
                </div>
                {motivo.length > 0 && motivo.trim().length < 5 && (
                  <p role="alert" className="text-xs text-destructive">
                    Informe o motivo com pelo menos 5 letras.
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setAberto(false)}>
                  Voltar
                </Button>
                <Button
                  disabled={!podeRegistrar}
                  onClick={() =>
                    registrar.mutate(
                      {
                        orderId: pedidoId,
                        tipo,
                        itens: escolhidos,
                        motivo: motivo.trim(),
                        enderecos: enderecosNum,
                      },
                      { onSuccess: () => setAberto(false) }
                    )
                  }
                >
                  Enviar para aprovacao
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}

        <Dialog open={recusando !== null} onOpenChange={fecharRecusa}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Recusar amostra</DialogTitle>
              <DialogDescription>
                Diga o motivo da recusa para o vendedor.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              aria-label="Motivo da recusa"
              rows={3}
              value={motivoRecusa}
              onChange={e => setMotivoRecusa(e.target.value)}
            />
            <DialogFooter>
              <Button variant="ghost" onClick={() => fecharRecusa(false)}>
                Voltar
              </Button>
              <Button
                variant="destructive"
                disabled={motivoRecusa.trim().length < 3 || decidir.isPending}
                onClick={() =>
                  decidir.mutate(
                    {
                      id: recusando as string,
                      aprovar: false,
                      motivoRecusa: motivoRecusa.trim(),
                    },
                    { onSuccess: () => fecharRecusa(false) }
                  )
                }
              >
                Confirmar recusa
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
