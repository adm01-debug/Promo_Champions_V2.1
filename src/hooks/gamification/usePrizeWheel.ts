import { useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface PrizeWheelSpin {
  id: string;
  prize_type: string;
  prize_value: number;
  prize_label: string;
  trigger_type: string;
  spun_at: string;
}

export interface PrizeSlice {
  id: string;
  label: string;
  type: string;
  value: number;
  color: string;
  probability: number;
}

/**
 * Prêmios ATIVOS da roleta, na ordem em que a roda é desenhada e na mesma ordem
 * em que a função spin_prize_wheel calcula prize_index
 * (sort_order, created_at, id). Configurados por admin em public.prize_wheel_prizes.
 */
export function usePrizeWheelPrizes() {
  return useQuery({
    queryKey: ['prize-wheel-prizes'],
    queryFn: async (): Promise<PrizeSlice[]> => {
      const { data, error } = await supabase
        .from('prize_wheel_prizes')
        .select('id, label, prize_type, prize_value, color, probability')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (error) throw error;
      return (data ?? []).map(p => ({
        id: p.id,
        label: p.label,
        type: p.prize_type,
        value: p.prize_value,
        color: p.color,
        probability: p.probability,
      }));
    },
    staleTime: 60_000,
  });
}

/** Acha o prêmio sorteado: pelo índice do servidor e, se a lista mudou, por rótulo/tipo/valor. */
export function acharPremioSorteado(
  prizes: readonly PrizeSlice[],
  result: {
    prize_index: number | null;
    prize_type: string;
    prize_value: number;
    prize_label: string;
  }
): { prizeIndex: number; prize: PrizeSlice } | null {
  const confere = (p: PrizeSlice | undefined) =>
    !!p &&
    p.type === result.prize_type &&
    p.value === result.prize_value &&
    p.label === result.prize_label;

  const porIndice = result.prize_index === null ? undefined : prizes[result.prize_index];
  if (porIndice && confere(porIndice)) {
    return { prizeIndex: result.prize_index as number, prize: porIndice };
  }
  const idx = prizes.findIndex(confere);
  const prize = prizes[idx];
  return prize ? { prizeIndex: idx, prize } : null;
}

export function usePrizeWheel(salespersonId?: string) {
  const queryClient = useQueryClient();
  const { data: prizes } = usePrizeWheelPrizes();
  const pendingRequestId = useRef<string | null>(null);

  const { data: availableSpins } = useQuery({
    queryKey: ['available-spins', salespersonId],
    queryFn: async () => {
      if (!salespersonId) return 0;
      const { data, error } = await supabase
        .from('available_spins')
        .select('spins_count')
        .eq('salesperson_id', salespersonId)
        .maybeSingle();
      if (error) throw error;
      return data?.spins_count || 0;
    },
    enabled: !!salespersonId,
  });

  const { data: history } = useQuery({
    queryKey: ['prize-history', salespersonId],
    queryFn: async (): Promise<PrizeWheelSpin[]> => {
      if (!salespersonId) return [];
      const { data, error } = await supabase
        .from('prize_wheel_spins')
        .select('*')
        .eq('salesperson_id', salespersonId)
        .order('spun_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: !!salespersonId,
  });

  const spin = useMutation({
    mutationFn: async () => {
      if (!salespersonId) throw new Error('No salesperson');
      if (!availableSpins || availableSpins <= 0) throw new Error('No spins available');

      // A mesma tentativa usa a mesma chave em caso de retry. O banco decide
      // o prêmio, bloqueia o saldo e registra tudo em uma transação atômica.
      const requestId = pendingRequestId.current ?? crypto.randomUUID();
      pendingRequestId.current = requestId;

      const { data, error } = await supabase.rpc('spin_prize_wheel', {
        p_request_id: requestId,
      });
      if (error) throw error;

      const result = data?.[0];
      const found = result && acharPremioSorteado(prizes ?? [], result);
      if (!result || !found) {
        // O giro já foi registrado no servidor: a tentativa acabou (a próxima usa outra
        // chave) e o vendedor vê o resultado no histórico, com a lista de prêmios atualizada.
        pendingRequestId.current = null;
        queryClient.invalidateQueries({ queryKey: ['prize-wheel-prizes'] });
        queryClient.invalidateQueries({ queryKey: ['prize-history'] });
        throw new Error(
          'A roleta foi atualizada durante o giro. Veja o resultado no histórico.'
        );
      }

      pendingRequestId.current = null;
      return { prizeIndex: found.prizeIndex, prize: found.prize };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['available-spins'] });
      queryClient.invalidateQueries({ queryKey: ['prize-history'] });
    },
  });

  return { availableSpins: availableSpins || 0, history, spin };
}
