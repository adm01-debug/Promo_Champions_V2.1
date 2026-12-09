import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface FalhaDeConversao {
  id: string;
  quote_id: string;
  error_code: string | null;
  error_message: string | null;
  latency_ms: number | null;
  created_at: string;
}

/**
 * Últimas conversões orçamento → venda que falharam, lidas direto da trilha bruta
 * `quote_conversion_audit` (RLS: só admin). Dá o erro exato por tentativa, que as views
 * agregadas não mostram.
 */
export function QuoteConversionFailuresCard({ limite = 10 }: { limite?: number }) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['quote-conversion-audit-falhas', limite],
    queryFn: async (): Promise<FalhaDeConversao[]> => {
      const { data, error } = await supabase
        .from('quote_conversion_audit')
        .select('id, quote_id, error_code, error_message, latency_ms, created_at')
        .eq('success', false)
        .order('created_at', { ascending: false })
        .limit(limite);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Falhas recentes de conversão</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <Skeleton className="h-24" />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Erro ao carregar as falhas:{' '}
            {(error as { message?: string } | null)?.message ?? 'desconhecido'}
          </p>
        ) : !data || data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma falha registrada.</p>
        ) : (
          data.map(f => (
            <div key={f.id} className="rounded border p-2 text-xs space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="destructive">{f.error_code ?? 'sem código'}</Badge>
                <span className="font-mono">{f.quote_id.slice(0, 8)}</span>
                <span className="ml-auto text-muted-foreground">
                  {new Date(f.created_at).toLocaleString('pt-BR')}
                  {f.latency_ms != null ? ` · ${Math.round(f.latency_ms)} ms` : ''}
                </span>
              </div>
              {f.error_message && (
                <p className="text-muted-foreground">{f.error_message}</p>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
