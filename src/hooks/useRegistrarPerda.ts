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

/** Motivo da perda aplicado ao lote do kanban (D026). */
export interface EntradaDoRegistroEmMassa extends RegistroDePerda {
  dealIds: string[];
  notesAtuaisPorId?: Record<string, string | null>;
}

export interface ResultadoDoRegistro {
  /** Quantas vendas tiveram o motivo gravado. */
  gravadas: number;
  /** Quantas foram barradas (RLS ou erro do banco). */
  barradas: number;
}

/**
 * Grava o motivo em várias vendas. Usado pelo cartão único (`dealId`) e pelo
 * lote do kanban (`dealIds`, D026).
 */
export async function registrarPerdaEm(
  registro: EntradaDoRegistroEmMassa
): Promise<ResultadoDoRegistro> {
  const { dealIds, notesAtuaisPorId, ...motivo } = registro;
  const { valido, erros } = validarRegistroDePerda(motivo);
  if (!valido) {
    throw new Error(`REGISTRO_INVALIDO: ${Object.values(erros).join(' ')}`);
  }
  if (dealIds.length === 0) return { gravadas: 0, barradas: 0 };

  const falhas: string[] = [];
  let gravadas = 0;
  for (const dealId of dealIds) {
    const atualizacao = montarAtualizacao(motivo, notesAtuaisPorId?.[dealId] ?? null);

    const { data, error } = await supabase
      .from('sales')
      .update(atualizacao)
      .eq('id', dealId)
      .select('id');

    if (error) {
      // Erro de banco sobe como veio (é falha de infraestrutura, não de permissão).
      if (gravadas === 0) throw error;
      falhas.push(dealId);
    } else if (!data || data.length === 0) {
      falhas.push(dealId);
    } else {
      gravadas += 1;
    }
  }
  // A RLS filtra linhas sem devolver erro: o que sobrou em `falhas` é o que
  // não foi gravado (normalmente venda de outro vendedor).
  if (gravadas === 0 && falhas.length > 0) throw new Error('SEM_PERMISSAO');
  return { gravadas, barradas: falhas.length };
}

export function useRegistrarPerda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ dealId, notesAtuais, ...motivo }: EntradaDoRegistro) =>
      registrarPerdaEm({
        ...motivo,
        dealIds: [dealId],
        notesAtuaisPorId: { [dealId]: notesAtuais ?? null },
      }),
    onSuccess: () => {
      // As telas de win/loss passam a ter o que mostrar; invalidar o que lê venda.
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      queryClient.invalidateQueries({ queryKey: ['win-loss-analysis'] });
      queryClient.invalidateQueries({ queryKey: ['objecoes-vendas-perdidas'] });
    },
  });
}
