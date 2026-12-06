/**
 * Registro do motivo da perda — a entrada que faltava no módulo de win/loss.
 *
 * POR QUE ISSO EXISTE
 *
 * Medido em produção em 02/12/2026, a cadeia inteira estava sem início:
 *
 *   275 vendas perdidas
 *     → 0 com `sales.loss_reason`
 *     → 0 com `sales.competitor_name`
 *     → 0 com `sales.notes`
 *     → `analyze-win-loss` só chama a IA quando `notes.length >= 10`
 *       (index.ts:33), então sempre caía no literal de fallback
 *     → as 500 linhas de `win_loss_analyses` são 397 "Não classificado"
 *       (ganhas) e 103 "Não informado" (perdidas). Nenhum motivo real.
 *
 * E não existia ponto nenhum no produto onde alguém dissesse por que a venda
 * foi perdida: arrastar o cartão para a coluna "Perdido" chama
 * `transition_sale_status` e nada mais. Nenhum campo, nenhuma pergunta.
 *
 * Com isso, os mais de 20 componentes de `src/components/win-loss/`
 * (LossReasonFlow, CompetitorBattleCard, ICPCorrelationMatrix,
 * WinLossReasonMatrix…), a WinLossAnalysisPage, o `export-winloss-pdf` e os
 * painéis de insight leem 500 linhas que não dizem nada.
 *
 * Este módulo é a regra de negócio do registro: vocabulário dos motivos,
 * validação, e a montagem da atualização. Puro, para ter teste próprio.
 */

/**
 * Vocabulário controlado, e não texto livre: a lista do dono (Valor, Prazo,
 * Atendimento, Desistiu da compra), que mora no contrato compartilhado com as
 * edge functions. Com texto livre, "preço", "Preço alto" e "caro" viram três
 * categorias e o agrupamento perde sentido.
 *
 * O motivo é OBRIGATÓRIO (cartão RB-042): sem um dos quatro, não grava. O
 * concorrente que levou o negócio e a observação continuam opcionais.
 */
import { ehMotivoDePerda } from '../../../supabase/functions/_shared/motivos-de-perda';

export {
  MOTIVOS_DE_PERDA,
  MAPA_MOTIVOS_ANTIGOS,
  ehMotivoDePerda,
  motivoCanonico,
  type MotivoDePerda,
} from '../../../supabase/functions/_shared/motivos-de-perda';

export interface RegistroDePerda {
  motivo: string;
  /** Quem levou o negócio, quando se sabe. Opcional. */
  concorrente?: string;
  /** Observação livre, sempre opcional. */
  observacao?: string;
}

export interface Validacao {
  valido: boolean;
  erros: Record<string, string>;
}

const limpo = (v: string | undefined): string => (v ?? '').trim();

export function validarRegistroDePerda(r: RegistroDePerda): Validacao {
  const erros: Record<string, string> = {};

  if (!ehMotivoDePerda(r.motivo)) {
    erros.motivo = 'Escolha o motivo da perda.';
  }

  return { valido: Object.keys(erros).length === 0, erros };
}

export interface AtualizacaoDaPerda {
  loss_reason: string;
  competitor_name: string | null;
  notes: string;
}

/**
 * Monta o que vai para a venda.
 *
 * Três decisões que valem registro:
 *
 *  • `loss_reason` guarda o motivo do vocabulário, não o texto livre — é o
 *    campo por onde a matriz agrupa. Texto livre vai para `notes`, não para
 *    `loss_reason`, para não criar categoria nova.
 *  • `notes` recebe uma frase montada com o motivo, o concorrente e a
 *    observação, SEMPRE com 10 caracteres ou mais. Esse é o gatilho que
 *    `analyze-win-loss` usa para chamar a classificação em vez de devolver
 *    "Não informado" (index.ts:33). Sem isso o registro preencheria
 *    `loss_reason` e a análise continuaria degenerada.
 *  • a observação anterior não é sobrescrita: se a venda já tem `notes`, a
 *    frase nova é acrescentada. Apagar o histórico de alguém para gravar o
 *    motivo seria perda de dado.
 */
export function montarAtualizacao(
  r: RegistroDePerda,
  notesAtuais?: string | null
): AtualizacaoDaPerda {
  const motivo = r.motivo;
  const concorrente = limpo(r.concorrente);
  const observacao = limpo(r.observacao);

  const partes = [`Perda registrada — motivo: ${motivo}.`];
  if (concorrente) partes.push(`Concorrente: ${concorrente}.`);
  if (observacao) partes.push(observacao);
  const frase = partes.join(' ');

  const anterior = (notesAtuais ?? '').trim();

  return {
    loss_reason: motivo,
    competitor_name: concorrente || null,
    notes: anterior ? `${anterior}\n\n${frase}` : frase,
  };
}
