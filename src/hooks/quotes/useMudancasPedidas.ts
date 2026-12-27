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

export function mudancaEmAberto(
  mudancas: readonly MudancaPedida[] | undefined,
  quoteId: string
): MudancaPedida | null {
  return mudancas?.find(m => m.quote_id === quoteId) ?? null;
}

/**
 * Os pedidos em aberto, de uma vez só: a lista de orçamentos não consulta cartão a cartão. Quem os
 * resolve é o banco, quando a proposta é enviada de novo, aprovada ou recusada.
 */
export function useMudancasPedidas() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async (): Promise<MudancaPedida[]> => {
      const { data, error } = await supabase
        .from('orcamento_mudanca')
        .select('id, quote_id, texto, canal, registrado_em')
        .is('resolvida_em', null)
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
      const { data, error } = await supabase.rpc('orcamento_registrar_mudanca', {
        p_quote_id: p.quoteId,
        p_texto: p.texto,
        p_canal: p.canal,
      });
      if (error) throw error;
      return data as { sem_vendedor?: boolean } | null;
    },
    onSuccess: resposta => {
      if (resposta?.sem_vendedor) {
        toast.warning(
          'Pedido registrado, mas o orçamento está sem vendedor. A gestão foi avisada.'
        );
      } else {
        toast.success('Pedido registrado. A tarefa foi aberta para o vendedor.');
      }
      void queryClient.invalidateQueries({ queryKey: CHAVE });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: erro => toast.error(fraseDoErro(erro)),
  });
}
