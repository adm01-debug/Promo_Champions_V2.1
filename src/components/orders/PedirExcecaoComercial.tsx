import { useState } from 'react';
import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';
import { CalendarClock, Coins, Truck } from 'lucide-react';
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
  usePedirExcecaoComercial,
  type ExcecaoComercialDoPedido,
  type TipoDeExcecao,
} from '@/hooks/comercial/usePedirExcecaoComercial';

const DECISAO_LABEL: Record<ExcecaoComercialDoPedido['decisao'], string> = {
  pendente: 'Aguardando a gestão comercial',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
};

const DECISAO_TOM: Record<
  ExcecaoComercialDoPedido['decisao'],
  'secondary' | 'default' | 'destructive'
> = {
  pendente: 'secondary',
  aprovada: 'default',
  recusada: 'destructive',
};

const TEXTO: Record<
  TipoDeExcecao,
  { titulo: string; acao: string; campo: string; exemplo: string }
> = {
  prazo: {
    titulo: 'Exceção de prazo',
    acao: 'Pedir exceção de prazo',
    campo: 'Por que este pedido precisa sair da política de prazo',
    exemplo:
      'Ex.: cliente aceitou receber em duas remessas; a primeira sai na data do evento.',
  },
  frete: {
    titulo: 'Exceção de frete',
    acao: 'Pedir exceção de frete',
    campo: 'Por que este pedido precisa sair da política de frete',
    exemplo: 'Ex.: cliente recorrente; assumir o frete para fechar a recompra do ano.',
  },
  pedido_minimo: {
    titulo: 'Abaixo do pedido mínimo',
    acao: 'Pedir exceção de pedido mínimo',
    campo: 'Por que este orçamento precisa sair abaixo do mínimo',
    exemplo: 'Ex.: primeira compra de um cliente com previsão de recompra maior.',
  },
};

const ICONE: Record<TipoDeExcecao, typeof CalendarClock> = {
  prazo: CalendarClock,
  frete: Truck,
  pedido_minimo: Coins,
};

interface PedirExcecaoComercialProps {
  tipo: TipoDeExcecao;
  /** Id do pedido; em `pedido_minimo`, id do orçamento. */
  pedidoId: string;
  numeroDoPedido: string;
  /** Aberto de fora: quem tentou enviar ou converter cai direto no motivo. */
  aberto?: boolean;
  onAbertoChange?: (aberto: boolean) => void;
}

/**
 * Porta de entrada do pedido de exceção da política comercial.
 *
 * O que entra aqui cai na fila de /politica-prazo ou /politica-frete, onde a
 * gestão comercial aprova ou recusa; exceção de prazo passa a contar no painel
 * de pontualidade ao lado do atraso por fornecedor.
 */
export function PedirExcecaoComercial({
  tipo,
  pedidoId,
  numeroDoPedido,
  aberto: abertoDeFora,
  onAbertoChange,
}: PedirExcecaoComercialProps) {
  const [abertoAqui, setAbertoAqui] = useState(false);
  const aberto = abertoDeFora ?? abertoAqui;
  const setAberto = (valor: boolean) => {
    setAbertoAqui(valor);
    onAbertoChange?.(valor);
  };
  const [motivo, setMotivo] = useState('');
  const { data: excecoes, isError, refetch } = useExcecoesDoPedido(tipo, pedidoId);
  const pedir = usePedirExcecaoComercial();

  const texto = TEXTO[tipo];
  const Icone = ICONE[tipo];
  const documento = tipo === 'pedido_minimo' ? 'orçamento' : 'pedido';
  const lista = excecoes ?? [];
  const temPendente = lista.some(x => x.decisao === 'pendente');

  const enviar = () => {
    pedir.mutate(
      { tipo, pedidoId, motivo },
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
          <Icone className="h-4 w-4 text-primary" />
          {texto.titulo}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar os pedidos de exceção deste {documento}.
            </p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {!isError && lista.length === 0 && (
          <p className="text-muted-foreground">
            Nenhuma exceção pedida para este {documento}.
          </p>
        )}

        {!isError &&
          lista.map(x => (
            <div key={x.id} className="space-y-1 border-b pb-2 last:border-b-0">
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-wrap">{x.motivo}</p>
                <Badge variant={DECISAO_TOM[x.decisao]}>
                  {tipo === 'pedido_minimo' && x.decisao === 'pendente'
                    ? ESPERANDO_AUTORIZACAO
                    : DECISAO_LABEL[x.decisao]}
                </Badge>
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
              {texto.acao}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{texto.acao}</DialogTitle>
              <DialogDescription>
                O {documento} #{numeroDoPedido} vai para a fila{' '}
                {tipo === 'pedido_minimo'
                  ? 'do Coordenador Comercial e da Coordenação do Financeiro, e um dos dois'
                  : 'da gestão comercial, que'}{' '}
                aprova ou recusa. Nada muda enquanto não houver decisão.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor={`motivo-excecao-${tipo}`}>{texto.campo}</Label>
              <Textarea
                id={`motivo-excecao-${tipo}`}
                rows={4}
                placeholder={texto.exemplo}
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
