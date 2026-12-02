import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/**
 * Agenda a call de retenção de uma conta em risco de churn.
 *
 * POR QUE PRECISA RESOLVER O CLIENTE
 *
 * `tasks` aceita `client_id` e `sale_id`, e nunca `account_id`
 * (src/hooks/tasks/useTaskMutations.ts:15-24). A conta vem de `accounts`, que
 * não tem coluna ligando a `clients`. O vínculo possível hoje é pelo nome — o
 * mesmo caminho que `client_churn_alerts_state` já usa, chaveada por
 * `client_name`.
 *
 * Se o nome não casar, a tarefa NÃO é criada em silêncio sem cliente: a
 * mutation falha com mensagem dizendo exatamente isso, para ninguém achar que
 * agendou e a tarefa ficar órfã.
 */

export interface EntradaAgendarRetencao {
  accountName: string;
  dueDate: string;
  dueTime?: string;
  observacao?: string;
}

/** Título da tarefa, com o nome da conta — é o que o vendedor vê na fila. */
export function tituloDaCall(accountName: string): string {
  return `Call de retenção: ${accountName}`;
}

export const CLIENTE_NAO_ENCONTRADO =
  'Não encontrei um cliente com esse nome para vincular a tarefa. Cadastre o cliente ou ajuste o nome da conta.';

export function useAgendarRetencao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (entrada: EntradaAgendarRetencao) => {
      const { data: cliente, error: erroCliente } = await supabase
        .from('clients')
        .select('id')
        .ilike('name', entrada.accountName)
        .limit(1)
        .maybeSingle();
      if (erroCliente) throw erroCliente;
      if (!cliente?.id) throw new Error(CLIENTE_NAO_ENCONTRADO);

      // A policy de INSERT de tasks exige salesperson_id = o vendedor logado
      // (ou admin/gestor), igual ao useCreateTask.
      const { data: vendedorId, error: erroVendedor } = await supabase.rpc(
        'get_current_salesperson_id'
      );
      if (erroVendedor) throw erroVendedor;

      const { data, error } = await supabase
        .from('tasks')
        .insert([
          {
            title: tituloDaCall(entrada.accountName),
            description: entrada.observacao || null,
            task_type: 'call',
            priority: 'high',
            due_date: entrada.dueDate,
            due_time: entrada.dueTime || null,
            client_id: cliente.id,
            salesperson_id: vendedorId || null,
            status: 'pending',
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Call de retenção agendada');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
