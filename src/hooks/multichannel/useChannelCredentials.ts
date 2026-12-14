import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type ChannelKind = 'whatsapp' | 'sms';
export type ProviderKind = 'twilio' | 'meta_cloud' | 'zapi' | 'messagebird' | 'evolution';

interface ChannelCredential {
  id: string;
  owner_id: string;
  channel: ChannelKind;
  provider: ProviderKind;
  label: string | null;
  from_number: string | null;
  enabled: boolean;
  verified_at: string | null;
  created_at: string;
}

// Colunas explícitas de propósito: `credentials` (jsonb) está fora do grant de
// `authenticated` desde a etapa 094 — o token de provedor nunca chega ao
// navegador. Pedir `*` faria a consulta falhar por permissão.
const CREDENTIAL_COLUMNS =
  'id, owner_id, channel, provider, label, from_number, enabled, verified_at, created_at';

export const useChannelCredentials = () => {
  return useQuery({
    queryKey: ['channel-credentials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('channel_credentials')
        .select(CREDENTIAL_COLUMNS)
        .order('created_at', { ascending: false });
      if (error) throw error;
      // eslint-disable-next-line no-restricted-syntax
      return (data ?? []) as unknown as ChannelCredential[];
    },
  });
};

export const useCreateChannelCredential = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      channel: ChannelKind;
      provider: ProviderKind;
      label?: string;
      from_number?: string;
      credentials: Record<string, string>;
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not authenticated');
      // RPC em vez de INSERT: o valor dos campos sensíveis vai para
      // `_internal_secrets` e a linha guarda apenas `internal:<chave>`
      // (etapa 094). Nada de token em texto puro no banco nem no retorno.
      /* eslint-disable no-restricted-syntax */
      const { data, error } = await (
        supabase.rpc as unknown as (
          fn: string,
          args: Record<string, unknown>
        ) => Promise<{ data: unknown; error: { message: string } | null }>
      )('create_channel_credential', {
        p_channel: input.channel,
        p_provider: input.provider,
        p_label: input.label ?? null,
        p_from_number: input.from_number ?? null,
        p_secrets: input.credentials,
      });
      /* eslint-enable no-restricted-syntax */
      if (error) throw new Error(error.message);
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['channel-credentials'] });
      toast.success('Canal conectado');
    },
    onError: (e: Error) => toast.error(`Erro ao conectar: ${e.message}`),
  });
};

export const useToggleChannelCredential = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('channel_credentials')
        .update({ enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['channel-credentials'] }),
  });
};

export const useDeleteChannelCredential = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('channel_credentials').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['channel-credentials'] });
      toast.success('Canal removido');
    },
  });
};

export const useTestChannelSend = () => {
  return useMutation({
    mutationFn: async (input: { channel: ChannelKind; to: string; body: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not authenticated');
      const { data, error } = await supabase.functions.invoke(
        'send-multichannel-message',
        {
          body: {
            ownerId: auth.user.id,
            channel: input.channel,
            to: input.to,
            body: input.body,
          },
        }
      );
      if (error) throw error;
      return data;
    },
    onSuccess: (data: { ok?: boolean; error?: string } | null) => {
      if (data?.ok) toast.success('Mensagem de teste enviada');
      else toast.error(`Falha: ${data?.error ?? 'desconhecido'}`);
    },
    onError: (e: Error) => toast.error(`Erro: ${e.message}`),
  });
};
