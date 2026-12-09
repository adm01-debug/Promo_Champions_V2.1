import { mensagemDeErro } from '@/lib/mensagemDeErro';
import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface EstadoDaConsultaProps {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  textoVazio: string;
  onRetry?: () => void;
  children: ReactNode;
}

/** Carregando / erro / vazio / conteúdo, com o mesmo visual em todos os cartões do workspace. */
export function EstadoDaConsulta({
  isLoading,
  error,
  isEmpty,
  textoVazio,
  onRetry,
  children,
}: EstadoDaConsultaProps) {
  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true" data-testid="estado-carregando">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }
  if (error) {
    const mensagem = mensagemDeErro(error);
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
      >
        <span className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          Não foi possível carregar: {mensagem}
        </span>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Tentar novamente
          </Button>
        )}
      </div>
    );
  }
  if (isEmpty) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{textoVazio}</p>;
  }
  return <>{children}</>;
}
