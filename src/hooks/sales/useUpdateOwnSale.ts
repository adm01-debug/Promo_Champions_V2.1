import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface CorrecaoDeNegocio {
  saleId: string;
  clientName?: string;
  productName?: string;
}

export function mensagemDeErro(error: unknown): string {
  const bruta = (error as { message?: unknown })?.message;
  const texto = typeof bruta === 'string' ? bruta : '';
  if (/Not authenticated as a salesperson/i.test(texto)) {
    return 'Seu usuário não está vinculado a um vendedor. Peça ao administrador para fazer o vínculo.';
  }
  if (/not found or not owned by you/i.test(texto)) {
    return 'Este negócio não está na sua carteira, então não pode ser corrigido por você.';
  }
  if (/permission denied|row-level security/i.test(texto)) {
    return 'Você não tem permissão para corrigir este negócio.';
  }
  return texto || 'Não foi possível salvar a correção.';
}

export function textoValido(valor: string): boolean {
  const limpo = valor.trim();
  return limpo.length >= 2 && limpo.length <= 200;
}

/**
 * Corrige cliente e produto de um negócio próprio pela RPC update_own_sale, que
 * só grava quando o vendedor logado é o dono da linha em `sales`.
 */
export function useUpdateOwnSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CorrecaoDeNegocio) => {
      const { error } = await supabase.rpc('update_own_sale', {
        p_sale_id: input.saleId,
        p_client_name: input.clientName?.trim() ? input.clientName.trim() : undefined,
        p_product_name: input.productName?.trim() ? input.productName.trim() : undefined,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Negócio corrigido');
    },
    onError: (error: unknown) => toast.error(mensagemDeErro(error)),
  });
}
