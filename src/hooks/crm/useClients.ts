import { Client } from '@/types';
import { CACHE_TIMES } from '@/constants';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useIndexEntity } from '@/hooks/semantic/useIndexEntity';
import { clientService } from '@/services/clientService';
import type { ClientsPage, ClientsPageQuery } from '@/services/clientService';
import type { TableInsert, TableUpdate } from '@/lib/supabase/typed-payloads';

export type { Client } from '@/types';

export const useClients = () => {
  return useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: () => clientService.getClients(),
    staleTime: CACHE_TIMES.STALE_TIME,
    gcTime: CACHE_TIMES.GC_TIME,
  });
};

/** Lista paginada server-side da página /clientes (range + count). */
export const useClientsPage = (query: ClientsPageQuery) => {
  return useQuery<ClientsPage>({
    queryKey: ['clients', 'page', query],
    queryFn: () => clientService.getClientsPage(query),
    staleTime: CACHE_TIMES.STALE_TIME,
    gcTime: CACHE_TIMES.GC_TIME,
    placeholderData: prev => prev,
  });
};

/** Lookup pontual pelo nome — usado pelo deep-link ?client360=. */
export const useClientByName = (name: string | null) => {
  return useQuery<Client | null>({
    queryKey: ['clients', 'by-name', name],
    queryFn: () => clientService.findClientByName(name ?? ''),
    enabled: !!name,
    staleTime: CACHE_TIMES.STALE_TIME,
  });
};

/** Formatos de cache que convivem sob o prefixo ['clients']. */
type ClientsCacheData = Client[] | ClientsPage | Client | null;

/**
 * Aplica o patch otimista em qualquer um dos três formatos de cache do prefixo
 * ['clients']: lista simples (useClients), página `{ rows, total }`
 * (useClientsPage) e lookup unitário (useClientByName). Tratar tudo como array
 * fazia `old.map`/`old.filter` lançar TypeError dentro do `onMutate`, o que
 * aborta a mutation antes do `mutationFn` — o servidor nunca era chamado.
 */
const applyToClientsCache = (
  old: ClientsCacheData | undefined,
  patch: (rows: Client[]) => Client[]
): ClientsCacheData | undefined => {
  if (!old) return old;
  if (Array.isArray(old)) return patch(old);
  if ('rows' in old) {
    const rows = patch(old.rows);
    return { ...old, rows, total: old.total - (old.rows.length - rows.length) };
  }
  return patch([old])[0] ?? null;
};

export const useCreateClient = () => {
  const queryClient = useQueryClient();
  const { index } = useIndexEntity();

  return useMutation({
    mutationFn: (input: TableInsert<'clients'>) =>
      clientService.createClient(
        // eslint-disable-next-line no-restricted-syntax
        input as unknown as Partial<Client> & Record<string, unknown>
      ),
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      if (data?.id) index('client', data.id);
      toast.success('Cliente criado com sucesso!');
    },
    onError: () => toast.error('Erro ao criar cliente'),
  });
};

export const useUpdateClient = () => {
  const queryClient = useQueryClient();
  const { index } = useIndexEntity();

  return useMutation({
    mutationFn: ({ id, ...updates }: { id: string } & TableUpdate<'clients'>) =>
      clientService.updateClient(
        id,
        // eslint-disable-next-line no-restricted-syntax
        updates as unknown as Partial<Client> & Record<string, unknown>
      ),
    onMutate: async newData => {
      await queryClient.cancelQueries({ queryKey: ['clients'] });
      const previous = queryClient.getQueriesData<ClientsCacheData>({
        queryKey: ['clients'],
      });
      queryClient.setQueriesData<ClientsCacheData>({ queryKey: ['clients'] }, old =>
        applyToClientsCache(old, rows =>
          rows.map(c => (c.id === newData.id ? { ...c, ...newData } : c))
        )
      );
      return { previous };
    },
    onSuccess: (data, vars) => {
      const id = data?.id ?? vars.id;
      if (id) index('client', id);
      toast.success('Cliente atualizado!');
    },
    onError: (_err, _vars, ctx) => {
      ctx?.previous?.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error('Erro ao atualizar cliente');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  });
};

export const useDeleteClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (clientId: string) => clientService.deleteClient(clientId),
    onMutate: async clientId => {
      await queryClient.cancelQueries({ queryKey: ['clients'] });
      const previous = queryClient.getQueriesData<ClientsCacheData>({
        queryKey: ['clients'],
      });
      queryClient.setQueriesData<ClientsCacheData>({ queryKey: ['clients'] }, old =>
        applyToClientsCache(old, rows => rows.filter(c => c.id !== clientId))
      );
      return { previous };
    },
    onSuccess: () => toast.success('Cliente excluído'),
    onError: (_err, _id, ctx) => {
      ctx?.previous?.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error('Erro ao excluir cliente');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  });
};
