import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useUserRoles } from '@/hooks/useUserRoles';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { fraseDoErro } from '@/lib/fraseDoErro';

type Funcoes = Database['public']['Functions'];
export type ClienteDeTeste = Funcoes['admin_marca_de_teste_clientes']['Returns'][number];
export type CorrecaoDeMarca =
  Funcoes['admin_marca_de_teste_historico']['Returns'][number];

/** O que o banco diz que mudou. */
export interface EfeitoDaCorrecao extends Record<string, unknown> {
  vendas: number;
  pedidos: number;
  orcamentos: number;
  comissoes: number;
  comissoes_novas: number;
  valor_comissoes: number;
  continuam_de_teste: number;
  pedidos_sem_envio: number;
}

export const contar = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

export const avisoDePedidosSemEnvio = (n: number) =>
  `${contar(n, 'pedido dele não foi', 'pedidos dele não foram')} para o Financeiro nem para os outros setores enquanto era de teste. Se a venda vale, refaça ${n === 1 ? 'o pedido' : 'cada pedido'}.`;

/** Só o administrador lê e corrige; quem garante é o banco (admin_marca_de_teste_*). */
export function useMarcaDeTeste() {
  const { isAdmin } = useUserRoles();
  const queryClient = useQueryClient();

  const clientes = useQuery({
    queryKey: ['marca-de-teste', 'clientes'],
    enabled: isAdmin,
    queryFn: async (): Promise<ClienteDeTeste[]> => {
      const { data, error } = await supabase.rpc('admin_marca_de_teste_clientes');
      if (error) throw error;
      return data;
    },
  });

  const historico = useQuery({
    queryKey: ['marca-de-teste', 'historico'],
    enabled: isAdmin,
    queryFn: async (): Promise<CorrecaoDeMarca[]> => {
      const { data, error } = await supabase.rpc('admin_marca_de_teste_historico');
      if (error) throw error;
      return data;
    },
  });

  const definir = useMutation({
    mutationFn: async (p: { clientId: string; deTeste: boolean; motivo: string }) => {
      const { data, error } = await supabase.rpc('admin_marca_de_teste_definir', {
        p_client_id: p.clientId,
        p_de_teste: p.deTeste,
        p_motivo: p.motivo,
      });
      if (error) throw error;
      return data as EfeitoDaCorrecao;
    },
    onSuccess: (efeito, { deTeste }) => {
      if (deTeste) {
        toast.success('Marca devolvida. O cliente voltou a ser de teste.');
      } else if (efeito.pedidos_sem_envio > 0) {
        toast.warning(
          `Marca tirada. ${avisoDePedidosSemEnvio(efeito.pedidos_sem_envio)}`,
          { duration: 15000 }
        );
      } else {
        toast.success('Marca tirada. O cliente já aparece nas telas.');
      }
      // Cliente, venda, pedido, comissão, meta e ranking mudaram juntos.
      void queryClient.invalidateQueries();
    },
    onError: erro =>
      toast.error(fraseDoErro(erro, 'Não foi possível corrigir. Tente de novo.')),
  });

  return { podeCorrigir: isAdmin, clientes, historico, definir };
}
