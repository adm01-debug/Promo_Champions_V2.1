import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export type OrigemEstoque = 'ajuste' | 'movimentacao';

export interface EventoDeEstoque {
  id: string;
  origem: OrigemEstoque;
  /** Variação com sinal: positivo entra, negativo sai; 0 quando a origem não informa o sinal. */
  variacao: number;
  /** Quantidade movimentada, sem sinal, como registrada na origem. */
  quantidade: number;
  motivo: string | null;
  /** Rótulo do tipo na origem (stock_movements.movement_type); null no log de ajustes. */
  tipo: string | null;
  criadoEm: string;
}

interface LinhaLog {
  id: string;
  change_amount: number;
  reason: string | null;
  created_at: string | null;
}

interface LinhaMovimentacao {
  id: string;
  movement_type: string;
  quantity: number;
  reason: string | null;
  created_at: string;
}

/**
 * Junta as duas trilhas de estoque do produto numa linha do tempo só.
 * - product_stock_log: variação com sinal (change_amount), lançada pelo cadastro do produto.
 * - stock_movements: quantidade sem sinal + tipo (entry soma, exit subtrai). Em 'adjustment' o
 *   banco não guarda o sinal: a variação fica 0 (não se inventa sinal) e a quantidade é exibida.
 */
export function mesclarHistoricoDeEstoque(
  log: readonly LinhaLog[],
  movimentos: readonly LinhaMovimentacao[]
): EventoDeEstoque[] {
  const doLog: EventoDeEstoque[] = log.map(l => ({
    id: `log-${l.id}`,
    origem: 'ajuste',
    variacao: l.change_amount,
    quantidade: Math.abs(l.change_amount),
    motivo: l.reason,
    tipo: null,
    criadoEm: l.created_at ?? '',
  }));
  const dosMovimentos: EventoDeEstoque[] = movimentos.map(m => ({
    id: `mov-${m.id}`,
    origem: 'movimentacao',
    variacao:
      m.movement_type === 'entry'
        ? m.quantity
        : m.movement_type === 'exit'
          ? -m.quantity
          : 0,
    quantidade: m.quantity,
    motivo: m.reason,
    tipo: m.movement_type,
    criadoEm: m.created_at,
  }));
  return [...doLog, ...dosMovimentos].sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1));
}

export const historicoDeEstoqueKey = (productId: string | undefined) =>
  ['product-stock-history', productId] as const;

/**
 * Histórico de estoque do produto. product_stock_log é legível por qualquer autenticado;
 * stock_movements só por admin/gestor (RLS) — para os demais, vem vazio e o histórico mostra só ajustes.
 */
export function useHistoricoDeEstoque(productId: string | undefined) {
  return useQuery({
    queryKey: historicoDeEstoqueKey(productId),
    enabled: !!productId,
    queryFn: async (): Promise<EventoDeEstoque[]> => {
      const [log, mov] = await Promise.all([
        supabase
          .from('product_stock_log')
          .select('id, change_amount, reason, created_at')
          .eq('product_id', productId as string)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('stock_movements')
          .select('id, movement_type, quantity, reason, created_at')
          .eq('product_id', productId as string)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);
      if (log.error) throw log.error;
      if (mov.error) throw mov.error;
      return mesclarHistoricoDeEstoque(log.data ?? [], mov.data ?? []);
    },
  });
}

/** Lança um ajuste em product_stock_log; a trigger do banco soma a variação em products.stock_quantity. */
export function useLancarAjusteDeEstoque(productId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { variacao: number; motivo: string }) => {
      if (!productId) throw new Error('Produto não informado');
      const { error } = await supabase.from('product_stock_log').insert({
        product_id: productId,
        change_amount: input.variacao,
        reason: input.motivo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: historicoDeEstoqueKey(productId) });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Ajuste de estoque lançado');
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível lançar o ajuste${e.message ? `: ${e.message}` : ''}`),
  });
}
