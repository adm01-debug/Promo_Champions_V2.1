import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface WhatsAppMessage {
  id: string;
  direction: 'inbound' | 'outbound';
  body: string;
  status: string | null;
  sentAt: string | null;
}

/**
 * Chave única da conversa de uma venda. Exportada para que o envio
 * (useWhatsApp) invalide exatamente esta consulta e a mensagem recém-gravada
 * apareça sem recarregar a tela.
 */
export const whatsappConversationsKey = (saleId: string | null | undefined) =>
  ['whatsapp-conversations', saleId] as const;

/**
 * Lê o histórico gravado em whatsapp_conversations para uma venda.
 *
 * A policy de SELECT da tabela já limita as linhas ao dono da venda e a gestor/admin
 * (supabase/migrations/20270314000000_*.sql), então basta filtrar por sale_id.
 */
export function useWhatsAppConversations(
  saleId: string | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: whatsappConversationsKey(saleId),
    enabled: Boolean(saleId) && options?.enabled !== false,
    queryFn: async (): Promise<WhatsAppMessage[]> => {
      const { data, error } = await supabase
        .from('whatsapp_conversations')
        .select('id, direction, body, status, sent_at')
        .eq('sale_id', saleId as string)
        .order('sent_at', { ascending: true });

      if (error) throw error;

      return (data ?? []).map(row => ({
        id: row.id,
        // `direction` é nullable no banco; só 'inbound' vem do cliente, o resto
        // é mensagem nossa.
        direction: row.direction === 'inbound' ? 'inbound' : 'outbound',
        body: row.body ?? '',
        status: row.status,
        sentAt: row.sent_at,
      }));
    },
  });
}
