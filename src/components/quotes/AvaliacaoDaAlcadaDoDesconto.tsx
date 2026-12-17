/**
 * Diz, no detalhe do orcamento, se o desconto cabe na alcada do vendedor que
 * criou o orcamento — antes de ele tentar enviar.
 *
 * Por que existe: a RPC `comercial_desconto_avaliar_vendedor` (migration
 * 20261230170000_alcada_desconto_parametrizada.sql:1049) e o hook
 * `useAvaliarDescontoVendedor` existiam e nenhuma tela os chamava. O vendedor
 * so descobria o estouro de alcada DEPOIS de o envio falhar com `42501`
 * (`useQuotes.ts:317` abre o pedido ao Coordenador nesse momento).
 *
 * A avaliacao e da alcada de `quotes.created_by`, nao de quem olha a tela (a
 * RPC le `v_quote.created_by`), entao gestor e admin veem a mesma resposta que
 * o vendedor dono do orcamento. Sem custo e sem margem: a variante
 * `_vendedor` remove esses campos.
 *
 * Limite conhecido, que esta no banco e nao aqui: o gatilho
 * `quotes_trava_desconto_acima_da_alcada` perdoa o desconto ja aprovado
 * (`supabase/schema.sql:23996`, le `approval_requests.percentual_concedido`),
 * mas a RPC `comercial_desconto_avaliar` so compara percentual contra alcada
 * (`supabase/schema.sql:15517`) e nao consulta `approval_requests`. Com uma
 * aprovacao ja concedida, o envio passa e esta linha continua avisando que
 * abrira um pedido. Alinhar as duas exige DDL na RPC.
 */
import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAvaliarDescontoVendedor } from '@/hooks/comercial/useAlcadaDesconto';

interface AvaliacaoDaAlcadaDoDescontoProps {
  quoteId: string;
  /** Percentual de desconto do orcamento (0–100). */
  percentual: number;
  /** So pede a avaliacao com o dialogo aberto. */
  ativo: boolean;
}

export function AvaliacaoDaAlcadaDoDesconto({
  quoteId,
  percentual,
  ativo,
}: AvaliacaoDaAlcadaDoDescontoProps) {
  const avaliar = useAvaliarDescontoVendedor();
  const { mutate } = avaliar;
  // A RPC recusa percentual fora de 0–100 (`percentual_invalido`), e desconto
  // zero nao tem alcada a estourar.
  const avaliavel = ativo && percentual > 0 && percentual <= 100;

  useEffect(() => {
    if (!avaliavel) return;
    mutate({ quoteId, percentual });
  }, [avaliavel, quoteId, percentual, mutate]);

  if (!avaliavel) return null;

  if (avaliar.isError) {
    return (
      <p className="text-xs text-muted-foreground" aria-live="polite">
        Não foi possível verificar a alçada deste desconto.
      </p>
    );
  }

  const avaliacao = avaliar.data;
  // `useMutation` nasce ociosa (`isPending: false`, `data: undefined`) e a chamada
  // so sai no `useEffect` acima, depois do primeiro render. Tratar so `isPending`
  // deixava o primeiro paint mudo e a linha aparecia de repente; a ausencia de
  // resposta cobre os dois momentos.
  if (!avaliacao) {
    return (
      <p
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Verificando a alçada do vendedor...
      </p>
    );
  }

  const alcada = Number(avaliacao.alcada_percentual ?? 0);

  if (avaliacao.precisa_aprovacao) {
    return (
      <p
        className="flex items-start gap-1.5 text-xs text-status-warning"
        aria-live="polite"
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Acima da alçada do vendedor ({alcada.toFixed(1)}%) em{' '}
          {Number(avaliacao.excede_em ?? 0).toFixed(1)} pontos: o envio abre um pedido ao
          Coordenador Comercial.
        </span>
      </p>
    );
  }

  return (
    <p
      className="flex items-start gap-1.5 text-xs text-status-success"
      aria-live="polite"
    >
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span>Dentro da alçada do vendedor (até {alcada.toFixed(1)}%).</span>
    </p>
  );
}
