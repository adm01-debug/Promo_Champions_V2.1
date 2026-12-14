import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Funil de prospeccao — recorte unico do indicador (etapa 134).
 *
 * Existe uma segunda versao desta funcao em `@/hooks/useSDRMetrics`, que
 * recortava os ultimos 90 dias. As duas usavam a mesma `queryKey`
 * (`prospecting-funnel`), entao quem importasse a errada lia o cache da outra
 * e mostrava numero diferente na mesma tela. Ficou este recorte: o funil e a
 * foto do pipeline agora, nao uma janela movel — 90 dias cortava negociacao de
 * ciclo longo (brinde personalizado passa disso) e fazia o "Fechados"
 * desaparecer da tela sem erro nenhum. `useSDRMetrics` reexporta daqui.
 */
export function useProspectingFunnel() {
  return useQuery({
    queryKey: ['prospecting-funnel'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data: sales, error } = await supabase.from('sales').select('status');
      // Sem esta checagem a falha de leitura virava funil zerado, indistinguivel
      // de "nao ha venda". O QueryCache global registra e a tela mostra o erro.
      if (error) throw error;

      const statusCounts = {
        lead: 0,
        qualified: 0,
        proposal: 0,
        negotiation: 0,
        completed: 0,
      };

      sales?.forEach(sale => {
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
    },
  });
}
