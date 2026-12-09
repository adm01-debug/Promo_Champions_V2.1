import { mensagemDeErro } from '@/lib/mensagemDeErro';
import { Briefcase } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useNegociosParaSelecao } from '@/hooks/deal-workspace/useDealSale';
import { formatBRL } from '@/lib/money';
import { DealWorkspacePanel } from './DealWorkspacePanel';

interface DealWorkspaceSelectorProps {
  saleId: string | null;
  onSelect: (saleId: string) => void;
}

/** Escolha do negócio + workspace dele (entrada da aba "Workspace do deal" em Inteligência de Deals). */
export function DealWorkspaceSelector({ saleId, onSelect }: DealWorkspaceSelectorProps) {
  const { data: negocios, isLoading, error } = useNegociosParaSelecao();

  if (isLoading) return <Skeleton className="h-10 w-full max-w-md" />;

  if (error) {
    return (
      <Card role="alert">
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          Não foi possível listar os negócios: {mensagemDeErro(error)}
        </CardContent>
      </Card>
    );
  }

  if (!negocios || negocios.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhum negócio disponível para o seu perfil.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex max-w-xl items-center gap-2">
        <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Select value={saleId ?? ''} onValueChange={onSelect}>
          <SelectTrigger aria-label="Escolher negócio">
            <SelectValue placeholder="Escolha um negócio" />
          </SelectTrigger>
          <SelectContent>
            {negocios.map(n => (
              <SelectItem key={n.id} value={n.id}>
                {n.client_name} · {n.product_name} · {formatBRL(n.amount)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {saleId ? (
        <DealWorkspacePanel key={saleId} saleId={saleId} />
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Escolha um negócio para ver comitê, qualificação, inspeções, riscos e insights.
        </p>
      )}
    </div>
  );
}
