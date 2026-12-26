import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useLimiteDeLigacoes } from '@/hooks/sales/useLimiteDeLigacoes';

interface Props {
  ligacoes: number;
  limite: number;
}

export function AvisoLimiteLigacoes({ ligacoes, limite }: Props) {
  if (limite <= 0 || ligacoes < limite) return null;
  return (
    <Alert variant="destructive">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription className="text-xs">
        Limite de ligações do dia atingido para este lead: {ligacoes} hoje, máximo de{' '}
        {limite}. Ligar de novo passa do limite das Regras de Contato.
      </AlertDescription>
    </Alert>
  );
}

export function ErroLimiteLigacoes() {
  return (
    <p className="text-xs text-muted-foreground">
      Não foi possível conferir o limite diário de ligações.
    </p>
  );
}

/** Aviso para telas que mostram um único lead. */
export function AvisoLimiteDoLead({ saleId }: { saleId: string }) {
  const { limite, ligacoesPorVenda, isError } = useLimiteDeLigacoes([saleId]);
  if (isError) return <ErroLimiteLigacoes />;
  return <AvisoLimiteLigacoes ligacoes={ligacoesPorVenda[saleId] ?? 0} limite={limite} />;
}
