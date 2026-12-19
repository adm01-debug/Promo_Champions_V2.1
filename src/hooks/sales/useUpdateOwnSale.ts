import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface CorrecaoDeNegocio {
  saleId: string;
  clientName?: string;
  productName?: string;
  /** Valor do negócio em reais. Ausente = não mexe em `sales.amount`. */
  amount?: number;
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
  if (/valor_abaixo_da_alcada/i.test(texto)) {
    return 'Essa redução de valor passa da sua alçada. Peça a correção ao gestor.';
  }
  if (/valor_invalido/i.test(texto)) {
    return 'O valor do negócio tem de ser maior que zero.';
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
 * Lê valor digitado em pt-BR ("12.500,50", "R$ 12500", "12500.5") e devolve o
 * número em reais, ou null quando não dá para ler. A vírgula é o separador
 * decimal; o ponto só é decimal quando não há vírgula e sobra um grupo que não
 * é milhar (ex.: "12500.5"). Sem isto, "12.500" viraria R$ 12,50.
 */
export function valorEmReais(entrada: string): number | null {
  const limpo = entrada.replace(/[R$\s\u00a0]/gi, '');
  if (!limpo) return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+([.,]\d+)?$/.test(limpo)) return null;

  const normalizado = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo.replace(/\.(?=\d{3}(\D|$))/g, '');

  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero <= 0) return null;
  return Math.round(numero * 100) / 100;
}

/**
 * Corrige cliente, produto e valor de um negócio próprio pela RPC
 * update_own_sale, que só grava quando o vendedor logado é o dono da linha em
 * `sales`. Redução de valor acima da alçada do vendedor volta como 42501.
 */
export function useUpdateOwnSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CorrecaoDeNegocio) => {
      const { error } = await supabase.rpc('update_own_sale', {
        p_sale_id: input.saleId,
        p_client_name: input.clientName?.trim() ? input.clientName.trim() : undefined,
        p_product_name: input.productName?.trim() ? input.productName.trim() : undefined,
        p_amount: input.amount,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      // O card do Pipeline lê ['pipeline-deals', filters] (usePipeline.ts:115);
      // sem esta linha o valor corrigido só aparecia no próximo refetch.
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      toast.success('Negócio corrigido');
    },
    onError: (error: unknown) => toast.error(mensagemDeErro(error)),
  });
}
