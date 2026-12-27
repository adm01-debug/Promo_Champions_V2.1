import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type MudancaPedida = Pick<
  Tables<'orcamento_mudanca'>,
  'id' | 'quote_id' | 'texto' | 'canal' | 'registrado_em'
>;

export const CANAIS_DA_RESPOSTA = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'E-mail' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'reuniao', label: 'Reunião' },
] as const;

const CHAVE = ['orcamento-mudancas'] as const;

/** O pedido vale até o orçamento ser enviado de novo. */
export function mudancaEmAberto(
  mudancas: readonly MudancaPedida[] | undefined,
  quote: { id: string; sent_at?: string | null }
): MudancaPedida | null {
  const enviado = quote.sent_at ? Date.parse(quote.sent_at) : -Infinity;
  return (
    mudancas?.find(
      m => m.quote_id === quote.id && Date.parse(m.registrado_em) > enviado
    ) ?? null
  );
}

/** Os pedidos mais recentes de uma vez só: a lista de orçamentos não consulta cartão a cartão. */
export function useMudancasPedidas() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async (): Promise<MudancaPedida[]> => {
      const { data, error } = await supabase
        .from('orcamento_mudanca')
        .select('id, quote_id, texto, canal, registrado_em')
        .order('registrado_em', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });
}

/** As recusas do banco chegam como "[CODIGO] frase para a pessoa". */
const fraseDoErro = (erro: unknown) => {
  const texto = (erro as { message?: string } | null)?.message ?? '';
  return /^\[[A-Z_]+\] /.test(texto)
    ? texto.replace(/^\[[A-Z_]+\] /, '')
    : 'Não foi possível registrar. Tente de novo.';
};

export function useRegistrarMudanca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (p: { quoteId: string; texto: string; canal: string }) => {
      const { error } = await supabase.rpc('orcamento_registrar_mudanca', {
        p_quote_id: p.quoteId,
        p_texto: p.texto,
        p_canal: p.canal,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Pedido registrado. A tarefa foi aberta para o vendedor.');
      void queryClient.invalidateQueries({ queryKey: CHAVE });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: erro => toast.error(fraseDoErro(erro)),
  });
}
