import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Phone, SkipForward, Clock, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useSnoozeItem, useCallLogsForSale } from '@/hooks/dialer/usePowerDialer';
import { dispositionLabel } from './dialerHelpers';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ClickToCallButton } from './ClickToCallButton';
import { AvisoLimiteDoLead } from '@/components/shared/AvisoLimiteLigacoes';

import { formatBRL } from '@/lib/money';
interface Props {
  itemId: string;
  saleId: string;
  score: number;
  onSkip: () => void;
}

export const CurrentCallCard = ({ itemId, saleId, score, onSkip }: Props) => {
  const [seconds, setSeconds] = useState(0);
  const snooze = useSnoozeItem();

  useEffect(() => {
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [itemId]);

  const { data: sale, isError: saleFailed } = useQuery({
    queryKey: ['sale-detail', saleId],
    enabled: !!saleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select('id, client_name, status, amount')
        .eq('id', saleId)
        .maybeSingle();
      // Erro descartado aqui fazia o card mostrar o cliente como "—" igual a
      // uma venda sem nome, escondendo que a leitura falhou em plena ligação.
      if (error) throw error;
      return data as {
        id: string;
        client_name: string;
        status: string;
        amount: number;
      } | null;
    },
  });

  const { data: contactPhone } = useQuery({
    queryKey: ['sale-primary-phone', saleId],
    enabled: !!saleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('account_contacts')
        .select('phone')
        .eq('sale_id', saleId)
        .not('phone', 'is', null)
        .order('is_primary', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data?.phone as string | null) ?? null;
    },
  });

  const { data: history } = useCallLogsForSale(saleId);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-primary animate-pulse" />
            <CardTitle className="text-section-title">Em ligação</CardTitle>
          </div>
          <Badge variant="outline" className="font-mono">
            {mm}:{ss}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-section-title">
              {saleFailed
                ? 'Falha ao carregar dados do cliente'
                : (sale?.client_name ?? '—')}
            </h2>
          </div>
          <div className="flex gap-2 mt-2">
            <Badge variant="secondary">Score: {score.toFixed(0)}</Badge>
            {sale?.status && <Badge variant="outline">{sale.status}</Badge>}
            {sale?.amount && <Badge variant="outline">{formatBRL(sale.amount)}</Badge>}
          </div>
        </div>

        {history && history.length > 0 && (
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-muted-foreground uppercase">
              Últimas chamadas
            </p>
            {history.slice(0, 3).map(h => (
              <div key={h.id} className="flex justify-between text-muted-foreground">
                <span>{dispositionLabel(h.disposition)}</span>
                <span>
                  {formatDistanceToNow(new Date(h.created_at), {
                    locale: ptBR,
                    addSuffix: true,
                  })}
                </span>
              </div>
            ))}
          </div>
        )}

        <AvisoLimiteDoLead saleId={saleId} />

        <div className="flex flex-wrap gap-2 pt-2">
          <ClickToCallButton
            toNumber={contactPhone}
            saleId={saleId}
            queueItemId={itemId}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => snooze.mutate({ item_id: itemId, snooze_minutes: 60 })}
            disabled={snooze.isPending}
          >
            <Clock className="h-4 w-4 mr-1" /> Adiar 1h
          </Button>
          <Button variant="outline" size="sm" onClick={onSkip}>
            <SkipForward className="h-4 w-4 mr-1" /> Pular
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
