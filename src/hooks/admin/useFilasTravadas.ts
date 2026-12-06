import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ordenarPorUrgencia, type LinhaDeFila } from '@/components/admin/filasTravadas';

/** Falha de chamada entre edge functions — o elo que quebra sem avisar. */
export interface FalhaDeEdge {
  id: string;
  function_name: string;
  target_function: string | null;
  error_message: string | null;
  created_at: string;
}

export interface FilasTravadas {
  supply: LinhaDeFila[];
  winloss: LinhaDeFila[];
  edgeFalhas: FalhaDeEdge[];
}

const LIMITE = 50;

/**
 * Lê as filas de saída e as falhas de chamada interna.
 *
 * Traz só o que não foi entregue (`status <> 'delivered'`): a fila inteira
 * cresce para sempre e o painel existe para mostrar o que está parado.
 */
export function useFilasTravadas() {
  return useQuery<FilasTravadas>({
    queryKey: ['admin-filas-travadas'],
    queryFn: async () => {
      const [supply, winloss, edge] = await Promise.all([
        supabase
          .from('supply_outbox')
          .select(
            'id, status, attempts, last_error, next_attempt_at, created_at, event, order_id'
          )
          .neq('status', 'delivered')
          .order('created_at', { ascending: true })
          .limit(LIMITE),
        supabase
          .from('winloss_webhook_outbox')
          .select(
            'id, status, attempts, last_error, next_attempt_at, created_at, event, sale_id'
          )
          .neq('status', 'delivered')
          .order('created_at', { ascending: true })
          .limit(LIMITE),
        supabase
          .from('edge_call_failures')
          .select('id, function_name, target_function, error_message, created_at')
          .order('created_at', { ascending: false })
          .limit(LIMITE),
      ]);

      if (supply.error) throw supply.error;
      if (winloss.error) throw winloss.error;
      if (edge.error) throw edge.error;

      const agora = Date.now();
      return {
        supply: ordenarPorUrgencia(
          (supply.data ?? []).map(l => ({
            id: l.id,
            status: l.status,
            attempts: l.attempts,
            last_error: l.last_error,
            next_attempt_at: l.next_attempt_at,
            created_at: l.created_at,
            event: l.event,
            referencia: l.order_id,
          })),
          agora
        ),
        winloss: ordenarPorUrgencia(
          (winloss.data ?? []).map(l => ({
            id: l.id,
            status: l.status,
            attempts: l.attempts,
            last_error: l.last_error,
            next_attempt_at: l.next_attempt_at,
            created_at: l.created_at,
            event: l.event,
            referencia: l.sale_id,
          })),
          agora
        ),
        edgeFalhas: (edge.data ?? []) as FalhaDeEdge[],
      };
    },
    refetchInterval: 60_000,
  });
}
