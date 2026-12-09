import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  paraPayload,
  validarQualificacao,
  type EntradaDeQualificacao,
  type Qualificacao,
} from '@/lib/pipeline/qualificacaoMql';

const chave = (saleId: string | null) => ['deal-workspace', 'mql', saleId];

/** Qualificações do negócio, a mais recente primeiro. */
export function useMqlQualifications(saleId: string | null) {
  return useQuery({
    queryKey: chave(saleId),
    enabled: !!saleId,
    queryFn: async (): Promise<Qualificacao[]> => {
      const { data, error } = await supabase
        .from('mql_qualifications')
        .select('*')
        .eq('sale_id', saleId as string)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Qualificacao[];
    },
  });
}

export function useSaveMqlQualification(saleId: string) {
  const qc = useQueryClient();
  const { salesperson } = useAuth();
  return useMutation({
    mutationFn: async ({
      id,
      entrada,
    }: {
      id?: string;
      entrada: EntradaDeQualificacao;
    }) => {
      const erros = validarQualificacao(entrada);
      if (erros.length > 0) throw new Error(erros[0]);
      const payload = paraPayload(entrada);
      if (id) {
        const { error } = await supabase
          .from('mql_qualifications')
          .update(payload)
          .eq('id', id);
        if (error) throw error;
        return;
      }
      // qualified_by tem FK para salespeople.id: sem vínculo de vendedor não há como gravar.
      if (!salesperson?.id) {
        throw new Error('Seu usuário não está vinculado a um vendedor.');
      }
      const { error } = await supabase
        .from('mql_qualifications')
        .insert({ ...payload, sale_id: saleId, qualified_by: salesperson.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Qualificação salva');
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível salvar a qualificação: ${e.message}`),
  });
}
