import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

interface EstadoConsultaProps {
  isLoading: boolean;
  error: unknown;
  vazio: boolean;
  textoVazio: string;
  textoErro: string;
  children: ReactNode;
}

/** Os três estados de toda consulta de tela: carregando, erro e vazio. */
export function EstadoConsulta({
  isLoading,
  error,
  vazio,
  textoVazio,
  textoErro,
  children,
}: EstadoConsultaProps) {
  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Carregando">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-3/4" />
      </div>
    );
  }
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Não foi possível carregar</AlertTitle>
        <AlertDescription>{textoErro}</AlertDescription>
      </Alert>
    );
  }
  if (vazio) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{textoVazio}</p>;
  }
  return <>{children}</>;
}
