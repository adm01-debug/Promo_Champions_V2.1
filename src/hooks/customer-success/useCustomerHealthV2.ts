import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lerSaudeV2, type SaudeV2 } from '@/lib/customerSuccess/saudeDoClienteV2';

/** Health score v2 de UMA conta pelo RPC compute_customer_health_v2 (fatores + ação recomendada). */
export function useCustomerHealthV2(accountId: string | null) {
  return useQuery({
    queryKey: ['customer-health-v2', accountId],
    enabled: !!accountId,
    staleTime: 60_000,
    queryFn: async (): Promise<SaudeV2> => {
      const { data, error } = await supabase.rpc(
        'compute_customer_health_v2' as never,
        {
          _account_id: accountId,
        } as never
      );
      if (error) throw error;
      const saude = lerSaudeV2(data);
      if (!saude) throw new Error('A conta não retornou health score.');
      return saude;
    },
  });
}
