import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { whatsappConversationsKey } from '@/hooks/useWhatsAppConversations';

export function useWhatsApp() {
  const [isSending, setIsSending] = useState(false);
  const queryClient = useQueryClient();

  const sendMessage = async (saleId: string, body: string, clientId?: string | null) => {
    setIsSending(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Sessão expirada — faça login novamente.');

      let to: string | null = null;
      if (clientId) {
        const { data: client } = await supabase
          .from('clients')
          .select('phone')
          .eq('id', clientId)
          .maybeSingle();
        to = client?.phone ?? null;
      }
      if (!to) {
        toast.error('Cliente sem telefone cadastrado para receber WhatsApp.');
        return false;
      }

      const { data, error } = await supabase.functions.invoke(
        'send-multichannel-message',
        {
          body: { ownerId: user.id, channel: 'whatsapp', to, body },
        }
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // O insert não lança: o erro vem no retorno. A mensagem já saiu, então a
      // falha aqui não pode virar "falha ao enviar" (provocaria reenvio).
      const { error: historyError } = await supabase
        .from('whatsapp_conversations')
        .insert({
          sale_id: saleId,
          direction: 'outbound',
          body,
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

      await supabase
        .from('sales')
        .update({
          whatsapp_last_interaction: new Date().toISOString(),
          whatsapp_status: 'active',
        })
        .eq('id', saleId);

      // A tabela não está na publicação do realtime, então quem atualiza o
      // histórico na tela é esta invalidação.
      await queryClient.invalidateQueries({
        queryKey: whatsappConversationsKey(saleId),
      });

      if (historyError) {
        toast.warning(
          'Mensagem enviada via WhatsApp, mas não registrada no histórico da venda. Não reenvie.'
        );
      } else {
        toast.success('Mensagem enviada via WhatsApp!');
      }
      return true;
    } catch (err) {
      toast.error(
        `Falha ao enviar mensagem via WhatsApp: ${err instanceof Error ? err.message : 'erro'}`
      );
      return false;
    } finally {
      setIsSending(false);
    }
  };

  return { sendMessage, isSending };
}
