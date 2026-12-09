import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';
import { fetchStageProbabilities } from '@/lib/stageProbabilities';
import { isLostSaleStatus, isOpenSaleStatus, isWonSaleStatus } from '@/constants';
import {
  calcularCalibracao,
  SEGMENTO_GERAL,
  type CalibracaoDoDeal,
  type FaixaCalibrada,
  type VendaAberta,
  type VendaFechada,
} from '@/lib/pipeline/calibracaoDeProbabilidade';

export interface FaixaGravada extends FaixaCalibrada {
  id: string;
  computed_at: string;
}

export interface CalibracaoGravada extends CalibracaoDoDeal {
  id: string;
  calibration_delta: number | null;
  computed_at: string;
  sales: { client_name: string; product_name: string; amount: number } | null;
}

const CHAVES = {
  faixas: ['calibracao-por-etapa', 'faixas'],
  deals: ['calibracao-por-etapa', 'deals'],
};

export function useFaixasDeCalibracao() {
  return useQuery({
    queryKey: CHAVES.faixas,
    queryFn: async (): Promise<FaixaGravada[]> => {
      const { data, error } = await supabase
        .from('win_calibration_buckets')
        .select('*')
        .order('stage', { ascending: true })
        .order('segment', { ascending: true })
        .order('bucket_min', { ascending: true });
      if (error) throw error;
      return (data ?? []) as FaixaGravada[];
    },
  });
}

export function useCalibracoesDosDeals() {
  return useQuery({
    queryKey: CHAVES.deals,
    queryFn: async (): Promise<CalibracaoGravada[]> => {
      const { data, error } = await supabase
        .from('win_probability_deal_calibrations')
        .select('*, sales:sale_id(client_name, product_name, amount)')
        .order('computed_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as never as CalibracaoGravada[];
    },
  });
}

/**
 * Recalcula as duas tabelas a partir do histórico de etapas (somente
 * admin/manager: é o que a RLS de escrita permite). Regra em
 * lib/pipeline/calibracaoDeProbabilidade.ts.
 */
export function useRecalcularCalibracaoPorEtapa() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const [vendas, historico, probabilidades] = await Promise.all([
        fetchAllRows<{
          id: string;
          status: string | null;
          segment: string | null;
          salesperson_id: string | null;
        }>((from, to) =>
          supabase
            .from('sales')
            .select('id, status, segment, salesperson_id')
            .is('deleted_at', null)
            .range(from, to)
        ),
        fetchAllRows<{ sale_id: string | null; stage: string }>((from, to) =>
          supabase.from('deal_stage_history').select('sale_id, stage').range(from, to)
        ),
        fetchStageProbabilities(),
      ]);

      const etapasPorVenda = new Map<string, Set<string>>();
      for (const h of historico) {
        if (!h.sale_id) continue;
        const set = etapasPorVenda.get(h.sale_id) ?? new Set<string>();
        set.add(h.stage);
        etapasPorVenda.set(h.sale_id, set);
      }

      const fechadas: VendaFechada[] = [];
      const abertas: VendaAberta[] = [];
      for (const v of vendas) {
        if (isWonSaleStatus(v.status) || isLostSaleStatus(v.status)) {
          fechadas.push({
            id: v.id,
            ganha: isWonSaleStatus(v.status),
            segmento: v.segment,
            etapas: [...(etapasPorVenda.get(v.id) ?? [])],
          });
        } else if (isOpenSaleStatus(v.status) && v.status) {
          abertas.push({
            id: v.id,
            etapa: v.status,
            segmento: v.segment,
            ownerId: v.salesperson_id,
          });
        }
      }

      const { faixas, deals } = calcularCalibracao(fechadas, abertas, probabilidades);
      const agora = new Date().toISOString();

      if (faixas.length > 0) {
        const { error } = await supabase.from('win_calibration_buckets').upsert(
          faixas.map(f => ({ ...f, computed_at: agora })),
          { onConflict: 'stage,segment,bucket_min' }
        );
        if (error) throw error;
      }
      if (deals.length > 0) {
        const { error } = await supabase.from('win_probability_deal_calibrations').upsert(
          deals.map(d => ({ ...d, computed_at: agora })),
          { onConflict: 'sale_id' }
        );
        if (error) throw error;
      }
      return { faixas: faixas.length, deals: deals.length, fechadas: fechadas.length };
    },
    onSuccess: r => {
      if (r.fechadas === 0) {
        toast.warning('Sem negócios fechados para calibrar', {
          description: 'A calibração usa o histórico de ganhos e perdas.',
        });
      } else {
        toast.success(
          `Calibração atualizada: ${r.faixas} faixas, ${r.deals} negócios abertos`
        );
      }
      qc.invalidateQueries({ queryKey: ['calibracao-por-etapa'] });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível recalcular a calibração: ${e.message}`),
  });
}

export { SEGMENTO_GERAL };
