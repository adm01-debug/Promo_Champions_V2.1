import { useQuery } from '@tanstack/react-query';
import { subDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { captureException } from '@/lib/errorTracking';

// Fonte unica do funil de prospeccao (etapa 134). O recorte de 90 dias e a
// definicao vigente: e o que `useSDRMetrics` ja calculava. A copia sem filtro
// que vivia dentro de `useSDRMetrics` foi removida.
export const PROSPECTING_FUNNEL_WINDOW_DAYS = 90;

export function useProspectingFunnel() {
  return useQuery({
    queryKey: ['prospecting-funnel', PROSPECTING_FUNNEL_WINDOW_DAYS],
    queryFn: async () => {
      try {
        const since = subDays(new Date(), PROSPECTING_FUNNEL_WINDOW_DAYS);
        const { data: sales, error } = await supabase
          .from('sales')
          .select('status')
          .gte('created_at', since.toISOString());

        if (error) throw error;

        const statusCounts = {
          lead: 0,
          qualified: 0,
          proposal: 0,
          negotiation: 0,
          completed: 0,
        };

        sales?.forEach((sale) => {
          const status = sale.status as keyof typeof statusCounts;
          if (status in statusCounts) {
            statusCounts[status]++;
          }
        });

        const total = sales?.length || 1;

        return [
          {
            stage: 'Leads',
            count: statusCounts.lead,
            percentage: (statusCounts.lead / total) * 100,
            color: '#6366f1',
          },
          {
            stage: 'Qualificados',
            count: statusCounts.qualified,
            percentage: (statusCounts.qualified / total) * 100,
            color: '#8b5cf6',
          },
          {
            stage: 'Proposta',
            count: statusCounts.proposal,
            percentage: (statusCounts.proposal / total) * 100,
            color: '#a855f7',
          },
          {
            stage: 'Negociação',
            count: statusCounts.negotiation,
            percentage: (statusCounts.negotiation / total) * 100,
            color: '#d946ef',
          },
          {
            stage: 'Fechados',
            count: statusCounts.completed,
            percentage: (statusCounts.completed / total) * 100,
            color: '#22c55e',
          },
        ];
      } catch (error) {
        captureException(error, 'useProspectingFunnel');
        throw error;
      }
    },
    staleTime: 10 * 60 * 1000,
  });
}
