import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { updatePayload } from '@/lib/supabase/typed-payloads';

interface WebhookSubscription {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  last_dispatch_at: string | null;
  last_status: number | null;
  created_at: string;
}

export function useWebhookSubscriptions() {
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ['winloss-webhooks'],
    queryFn: async (): Promise<WebhookSubscription[]> => {
      // Nunca select('*'): esta tabela tem a coluna `secret` (Etapa 093,
      // 04-PLANO.md A-102). Lista só o que a tela usa.
      const { data, error } = await supabase
        .from('winloss_webhook_subscriptions')
        .select('id, url, events, active, last_dispatch_at, last_status, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

  const create = useMutation({
    mutationFn: async ({ url, events }: { url: string; events: string[] }) => {
      // O segredo nasce no servidor (RPC) e nunca transita do cliente para o
      // banco — ver migration 20261219360000 (renumerada de 20261218160000).
      const { data, error } = await supabase.rpc('create_winloss_webhook_subscription', {
        p_url: url,
        p_events: events,
      });
      if (error) throw error;
      return data?.[0] ?? null;
    },
    onSuccess: created => {
      qc.invalidateQueries({ queryKey: ['winloss-webhooks'] });
      if (created?.secret) {
        toast.success('Webhook criado — copie o segredo agora', {
          description: created.secret,
          duration: Infinity,
          closeButton: true,
        });
      } else {
        toast.success('Webhook criado');
      }
    },
    onError: e => toast.error(e instanceof Error ? e.message : 'Erro ao criar'),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase
        .from('winloss_webhook_subscriptions')
        .update(updatePayload('winloss_webhook_subscriptions', { active }))
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['winloss-webhooks'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('winloss_webhook_subscriptions')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['winloss-webhooks'] });
      toast.success('Webhook removido');
    },
  });

  return {
    list,
    create: create.mutate,
    toggle: toggle.mutate,
    remove: remove.mutate,
    isCreating: create.isPending,
  };
}
