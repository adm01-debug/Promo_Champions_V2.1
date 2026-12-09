import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  paraPayload,
  validarMembro,
  type EntradaDeMembro,
  type MembroDoComite,
} from '@/lib/pipeline/comiteDeCompra';

const chave = (saleId: string | null) => ['deal-workspace', 'comite', saleId];

export function useBuyingCommittee(saleId: string | null) {
  return useQuery({
    queryKey: chave(saleId),
    enabled: !!saleId,
    queryFn: async (): Promise<MembroDoComite[]> => {
      const { data, error } = await supabase
        .from('buying_committee')
        .select('*')
        .eq('sale_id', saleId as string)
        .order('influence_level', { ascending: false })
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as MembroDoComite[];
    },
  });
}

export function useSaveCommitteeMember(saleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, entrada }: { id?: string; entrada: EntradaDeMembro }) => {
      const erros = validarMembro(entrada);
      if (erros.length > 0) throw new Error(erros[0]);
      const payload = paraPayload(entrada);
      const query = id
        ? supabase.from('buying_committee').update(payload).eq('id', id)
        : supabase.from('buying_committee').insert({ ...payload, sale_id: saleId });
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.id ? 'Contato atualizado' : 'Contato adicionado ao comitê');
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) => toast.error(`Não foi possível salvar o contato: ${e.message}`),
  });
}

export function useDeleteCommitteeMember(saleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('buying_committee').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Contato removido do comitê');
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível remover o contato: ${e.message}`),
  });
}
