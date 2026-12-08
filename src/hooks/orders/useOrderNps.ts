import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { TrackingNps } from '@/lib/orderTracking/trackingState';

function saleIdFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const value = (metadata as Record<string, unknown>).sale_id;
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * Pesquisa de satisfação ligada ao pedido.
 *
 * `nps_surveys` referencia a venda (`sale_id`), não o pedido: o vínculo vem do
 * `metadata.sale_id` gravado na conversão do orçamento e, quando ausente, da
 * venda vinculada à cotação de origem.
 */
export function useOrderNps(metadata: unknown, quoteId: string | null) {
  const metadataSaleId = saleIdFromMetadata(metadata);

  return useQuery({
    queryKey: ['order-nps', metadataSaleId, quoteId],
    queryFn: async (): Promise<TrackingNps | null> => {
      let saleId = metadataSaleId;

      if (!saleId && quoteId) {
        const { data: quote, error: quoteError } = await supabase
          .from('quotes')
          .select('sale_id')
          .eq('id', quoteId)
          .maybeSingle();

        if (quoteError) throw quoteError;
        saleId = quote?.sale_id ?? null;
      }

      if (!saleId) return null;

      const { data, error } = await supabase
        .from('nps_surveys')
        .select('sent_at, responded_at, score')
        .eq('sale_id', saleId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return (data as TrackingNps | null) ?? null;
    },
  });
}
