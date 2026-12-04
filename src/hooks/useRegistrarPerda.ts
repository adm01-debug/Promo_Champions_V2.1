/**
 * Gravação do motivo da perda na venda.
 *
 * Escreve `loss_reason`, `competitor_name` e `notes` — ver
 * `src/components/pipeline/motivoDePerda.ts` para o porquê dos três campos.
 *
 * `.select('id')` e checagem de linha NÃO são enfeite: a RLS do Postgres
 * **filtra linhas, não devolve erro**. Um UPDATE que a policy barra volta com
 * `error: null` e zero linhas, e sem conferir isso a tela diria "motivo
 * registrado" sem ter gravado nada. As policies de UPDATE em `sales` liberam
 * admin/gestor e o vendedor dono da venda ("Salespeople can update their own
 * sales", com USING e WITH CHECK), então um vendedor mexendo em venda de
 * outro cai exatamente nesse caso.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  montarAtualizacao,
  validarRegistroDePerda,
  type RegistroDePerda,
} from '@/components/pipeline/motivoDePerda';

export interface EntradaDoRegistro extends RegistroDePerda {
  dealId: string;
  /** Observação já gravada na venda, para não ser sobrescrita. */
  notesAtuais?: string | null;
}

export function useRegistrarPerda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ dealId, notesAtuais, ...registro }: EntradaDoRegistro) => {
      const { valido, erros } = validarRegistroDePerda(registro);
      if (!valido) {
        throw new Error(`REGISTRO_INVALIDO: ${Object.values(erros).join(' ')}`);
      }

      const atualizacao = montarAtualizacao(registro, notesAtuais);

      const { data, error } = await supabase
        .from('sales')
        .update(atualizacao)
        .eq('id', dealId)
        .select('id');

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('SEM_PERMISSAO');
      }
      return atualizacao;
    },
    onSuccess: () => {
      // As telas de win/loss passam a ter o que mostrar; invalidar o que lê venda.
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      queryClient.invalidateQueries({ queryKey: ['win-loss-analysis'] });
      queryClient.invalidateQueries({ queryKey: ['objecoes-vendas-perdidas'] });
    },
  });
}
