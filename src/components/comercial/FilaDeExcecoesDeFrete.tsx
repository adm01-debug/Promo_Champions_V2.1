import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatBRL } from '@/lib/money';
import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  useDecidirExcecao,
  useExcecoes,
  type ExcecaoComercial,
} from '@/hooks/comercial/useComercialPoliticas';

const DECISAO_LABEL: Record<string, string> = {
  pendente: 'Pendente',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
};

const decisaoDe = (x: ExcecaoComercial) => x.decisao ?? 'pendente';

const TITULO = {
  frete: 'exceções de frete',
  pedido_minimo: 'exceções de pedido mínimo',
} as const;

/** Orçamento, cliente e valor a que a exceção se refere (só existe em pedido mínimo). */
function OrcamentoDaExcecao({ excecao }: { excecao: ExcecaoComercial }) {
  // A Coordenação do Financeiro não abre a tela de orçamentos de outra pessoa.
  const { canApproveCommercialDiscount } = useUserRoles();
  if (excecao.tipo !== 'pedido_minimo' || !excecao.referencia_id) return null;
  return (
    <p className="text-xs">
      Orçamento {excecao.numero} · {excecao.cliente} ·{' '}
      {formatBRL(Number(excecao.valor_referencia ?? 0), { decimals: 2 })}. A aprovação
      vale para este valor ou maior.{' '}
      {canApproveCommercialDiscount && (
        <Link
          className="text-primary underline"
          to={`/orcamentos?orcamento=${excecao.referencia_id}`}
        >
          Abrir orçamento
        </Link>
      )}
    </p>
  );
}

/**
 * Fila de decisão das exceções comerciais que não têm tela própria.
 *
 * O hook `useExcecoes` já aceitava 'frete' e nenhuma tela chamava com esse
 * valor: a política de frete só tinha simulador, sem onde aprovar ou recusar o
 * pedido de quem precisa sair dela.
 */
export function FilaDeExcecoes({ tipo }: { tipo: keyof typeof TITULO }) {
  const { data: excecoes, isError, refetch } = useExcecoes(tipo);
  const decidir = useDecidirExcecao();
  const [observacoes, setObservacoes] = useState<Record<string, string>>({});

  const lista = excecoes ?? [];

  const responder = (id: string, decisao: 'aprovada' | 'recusada') => {
    decidir.mutate(
      { id, decisao, observacao: observacoes[id]?.trim() || undefined },
      { onSuccess: () => setObservacoes(o => ({ ...o, [id]: '' })) }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Fila de {TITULO[tipo]}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar a fila de {TITULO[tipo]}.
            </p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {!isError && lista.length === 0 && (
          <p className="text-muted-foreground">Nenhuma exceção pedida.</p>
        )}

        {!isError &&
          lista.map(x => {
            const decisao = decisaoDe(x);
            return (
              <div key={x.id} className="space-y-2 border-b pb-3 last:border-b-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="whitespace-pre-wrap">{x.motivo}</p>
                  <Badge variant={decisao === 'pendente' ? 'secondary' : 'default'}>
                    {DECISAO_LABEL[decisao] ?? decisao}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Pedida em {new Date(x.created_at).toLocaleString('pt-BR')}
                  {x.decidido_em
                    ? ` · decidida em ${new Date(x.decidido_em).toLocaleString('pt-BR')}`
                    : ''}
                </p>
                <OrcamentoDaExcecao excecao={x} />
                {x.observacao && (
                  <p className="text-xs text-muted-foreground">
                    Resposta registrada: {x.observacao}
                  </p>
                )}
                {decisao === 'pendente' && x.pode_decidir === false && (
                  <p className="text-xs text-muted-foreground">{ESPERANDO_AUTORIZACAO}</p>
                )}
                {decisao === 'pendente' && x.pode_decidir !== false && (
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={`Observação da decisão: ${x.motivo}`}
                      placeholder="Observação (opcional)"
                      value={observacoes[x.id] ?? ''}
                      onChange={e =>
                        setObservacoes(o => ({ ...o, [x.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Aprovar exceção: ${x.motivo}`}
                      disabled={decidir.isPending}
                      onClick={() => responder(x.id, 'aprovada')}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Recusar exceção: ${x.motivo}`}
                      disabled={decidir.isPending}
                      onClick={() => responder(x.id, 'recusada')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
      </CardContent>
    </Card>
  );
}

export const FilaDeExcecoesDeFrete = () => <FilaDeExcecoes tipo="frete" />;
