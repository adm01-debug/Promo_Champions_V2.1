import type { ReactNode } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ROTULO_SEVERIDADE, type Severidade } from '@/lib/ops/saudeOperacional';

export function BadgeSeveridade({ severidade }: { severidade: Severidade }) {
  const variante =
    severidade === 'critico'
      ? 'destructive'
      : severidade === 'atencao'
        ? 'warning'
        : 'success';
  return <Badge variant={variante}>{ROTULO_SEVERIDADE[severidade]}</Badge>;
}

export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
}

export function formatarBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

export function idCurto(id: string | null): string {
  return id ? id.slice(0, 8) : '—';
}

/** Estados padrão de carregando / erro / vazio para qualquer aba. */
export function EstadoConsulta({
  carregando,
  erro,
  vazio,
  mensagemVazio,
  aoTentarNovamente,
  children,
}: {
  carregando: boolean;
  erro: unknown;
  vazio: boolean;
  mensagemVazio: string;
  aoTentarNovamente?: () => void;
  children: ReactNode;
}) {
  if (carregando) {
    return (
      <div className="space-y-2" role="status" aria-label="Carregando">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (erro) {
    const texto = erro instanceof Error ? erro.message : 'erro desconhecido';
    return (
      <Card className="border-destructive">
        <CardContent
          className="flex flex-wrap items-center gap-3 p-4 text-sm text-destructive"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden />
          <span>Erro ao carregar: {texto}</span>
          {aoTentarNovamente && (
            <Button size="sm" variant="outline" onClick={aoTentarNovamente}>
              Tentar de novo
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }
  if (vazio) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-sm text-muted-foreground">
        <Inbox className="h-5 w-5" aria-hidden />
        <span>{mensagemVazio}</span>
      </div>
    );
  }
  return <>{children}</>;
}

export function Indicador({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: ReactNode;
  destaque?: 'critico' | 'atencao';
}) {
  const cor =
    destaque === 'critico'
      ? 'text-destructive'
      : destaque === 'atencao'
        ? 'text-warning'
        : '';
  return (
    <div className="rounded-lg border bg-card px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </p>
      <div className={`mt-1 text-2xl font-semibold ${cor}`}>{valor}</div>
    </div>
  );
}

export const OPCOES_JANELA_HORAS = [
  { valor: '1', rotulo: 'Última hora' },
  { valor: '6', rotulo: 'Últimas 6 horas' },
  { valor: '24', rotulo: 'Últimas 24 horas' },
  { valor: '168', rotulo: 'Últimos 7 dias' },
  { valor: '720', rotulo: 'Últimos 30 dias' },
] as const;
