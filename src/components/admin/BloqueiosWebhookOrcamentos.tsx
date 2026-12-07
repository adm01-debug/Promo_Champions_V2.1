import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ShieldAlert } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ACAO_DO_WEBHOOK_DE_ORCAMENTOS,
  agruparPorIp,
  rotuloDoIp,
  type BloqueioRow,
} from './bloqueiosWebhook';

const JANELA_HORAS = 24;

/**
 * Bloqueios do limitador do webhook `receive-quote-sync` nas últimas 24h.
 * Lê `rate_limit_logs` (RLS: só admin/gestor), que é onde `_shared/rate-limit.ts`
 * grava cada bloqueio, com o IP do chamador.
 */
export function BloqueiosWebhookOrcamentos() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['rate-limit-bloqueios', ACAO_DO_WEBHOOK_DE_ORCAMENTOS],
    queryFn: async (): Promise<BloqueioRow[]> => {
      const desde = new Date(Date.now() - JANELA_HORAS * 3600_000).toISOString();
      const { data, error } = await supabase
        .from('rate_limit_logs')
        .select('id, identifier, request_count, created_at')
        .eq('action', ACAO_DO_WEBHOOK_DE_ORCAMENTOS)
        .eq('blocked', true)
        .gte('created_at', desde)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 60000,
  });

  const porIp = agruparPorIp(data ?? []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-primary" />
          Bloqueios por excesso de chamadas (últimas {JANELA_HORAS}h)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">
            Carregando…
          </div>
        ) : isError ? (
          <div className="text-sm text-destructive py-4 text-center">
            Não foi possível carregar os bloqueios.
          </div>
        ) : porIp.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            Nenhum bloqueio nas últimas {JANELA_HORAS}h.
          </div>
        ) : (
          <div className="space-y-2" data-testid="lista-bloqueios">
            {porIp.map(b => (
              <div
                key={b.ip}
                className="flex items-center gap-3 p-3 rounded-lg border bg-card"
              >
                <span className="text-sm font-medium flex-1 min-w-0 truncate">
                  {rotuloDoIp(b.ip)}
                </span>
                <Badge variant="outline" className="text-xs">
                  {b.bloqueios} bloqueio{b.bloqueios === 1 ? '' : 's'}
                </Badge>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  último:{' '}
                  {b.ultimoEm
                    ? format(new Date(b.ultimoEm), "dd/MM 'às' HH:mm", { locale: ptBR })
                    : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
