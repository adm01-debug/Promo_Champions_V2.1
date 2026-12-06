import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { useToast } from '@/hooks/use-toast';

interface StagnantTasksResult {
  message: string;
  tasksCreated: number;
  stagnantDealsFound?: number;
  dealsAlreadyWithTasks?: number;
  thresholdDays?: number;
}

export function useCreateStagnantTasks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (): Promise<StagnantTasksResult> => {
      const { data, error } = await supabase.functions.invoke('create-stagnant-tasks');

      if (error) throw error;
      return data as StagnantTasksResult;
    },
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });

      if (data.tasksCreated > 0) {
        toast({
          title: 'Tarefas criadas!',
          description: `${data.tasksCreated} tarefa(s) de follow-up criada(s) para deals estagnados.`,
        });
      } else {
        toast({
          title: 'Nenhum deal estagnado',
          description:
            'Todos os deals estão em movimento ou já possuem tarefas pendentes.',
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao criar tarefas',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export interface StagnantDeal {
  id: string;
  client_name: string | null;
  product_name: string | null;
  amount: number | null;
  status: string;
  salesperson_id: string | null;
  updated_at: string;
  /** Dias parado, calculado pela function a partir de updated_at. */
  days_stagnant: number;
  /** Ja existe tarefa pendente para o deal (gerar de novo nao duplica). */
  has_task: boolean;
}

export interface StagnantAnalysis {
  message: string;
  tasksCreated: 0;
  stagnantDealsFound: number;
  dealsAlreadyWithTasks: number;
  thresholdDays: number;
  deals: StagnantDeal[];
}

/**
 * F2403 — lista de deals esquecidos (parado alem do limite) sem criar nada.
 * A criacao continua no `useCreateStagnantTasks`; aqui so se le.
 */
export function useStagnantDeals(thresholdDays?: number) {
  return useQuery({
    queryKey: ['stagnant-deals', thresholdDays ?? 'default'],
    queryFn: async (): Promise<StagnantAnalysis> => {
      const { data, error } = await supabase.functions.invoke('create-stagnant-tasks', {
        body: { action: 'analyze', threshold_days: thresholdDays },
      });
      if (error) throw error;
      return data as StagnantAnalysis;
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Empurra a data de atualizacao de cada deal selecionado para agora, o que
 * tira a venda da lista de estagnados e registra a revisao no historico da
 * tabela. Usado pelo bulk "Marcar como revisado".
 */
export function useMarkDealsReviewed() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (dealIds: string[]) => {
      if (dealIds.length === 0) return 0;
      const now = new Date().toISOString();
      const touched = await chunkedIn<{ id: string }>(
        dealIds,
        (chunk) =>
          supabase
            .from('sales')
            .update({ updated_at: now }, { count: 'exact' })
            .in('id', chunk as string[])
            .select('id'),
        { label: 'useStagnantTasks: reativar vendas' }
      );
      return touched.length;
    },
    onSuccess: total => {
      queryClient.invalidateQueries({ queryKey: ['stagnant-deals'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast({
        title: 'Deals revisados',
        description: `${total} deal(s) saíram da fila de esquecidos.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao marcar como revisado',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}
