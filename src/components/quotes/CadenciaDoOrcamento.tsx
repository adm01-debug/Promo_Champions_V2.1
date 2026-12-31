import { useState } from 'react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCadences } from '@/hooks/cadences/useCadenceQueries';
import { useEscolherCadenciaDoOrcamento } from '@/hooks/cadences/useQuoteCadences';
import type { Quote } from '@/hooks/useQuotes';

const PADRAO = 'padrao';

/**
 * Em rascunho, o vendedor escolhe a cadência de follow-up que começa no envio. Sem
 * escolha, o banco aplica a padrão e abre uma tarefa para revisar.
 */
export function CadenciaDoOrcamento({ quote }: { quote: Quote }) {
  const { data, isLoading, isError } = useCadences();
  const escolher = useEscolherCadenciaDoOrcamento();
  // O diálogo guarda a cópia do orçamento de quando abriu: a escolha feita aqui vale na tela.
  const [escolhida, setEscolhida] = useState(quote.cadencia_id ?? PADRAO);

  const opcoes = (data ?? []).filter(
    c => c.is_active && (!c.cadence_type || c.cadence_type === 'quote_followup')
  );
  const foraDeUso =
    data !== undefined && escolhida !== PADRAO && !opcoes.some(c => c.id === escolhida);

  const mudar = (valor: string) => {
    const anterior = escolhida;
    setEscolhida(valor);
    escolher.mutate(
      { quoteId: quote.id, cadenciaId: valor === PADRAO ? null : valor },
      { onError: () => setEscolhida(anterior) }
    );
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor="cadencia-do-orcamento">Cadência de follow-up</Label>
      <Select
        value={escolhida}
        onValueChange={mudar}
        disabled={isLoading || isError || escolher.isPending}
      >
        <SelectTrigger id="cadencia-do-orcamento" className="max-w-sm">
          <SelectValue placeholder="Carregando..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={PADRAO}>Padrão do sistema</SelectItem>
          {foraDeUso && (
            <SelectItem value={escolhida} disabled>
              Cadência fora de uso
            </SelectItem>
          )}
          {opcoes.map(c => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError ? (
        <p role="alert" className="text-xs text-destructive">
          Não foi possível carregar as cadências.
        </p>
      ) : foraDeUso ? (
        <p role="status" className="text-xs text-status-warning">
          A cadência escolhida saiu de uso: no envio entra a padrão. Escolha outra.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Começa quando o orçamento for enviado ao cliente.
        </p>
      )}
    </div>
  );
}
