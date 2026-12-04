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
 * Vocabulário controlado, e não texto livre.
 *
 * A matriz de motivos e o fluxo de perda agrupam por motivo: com texto livre,
 * "preço", "Preço alto" e "caro" viram três categorias e o agrupamento perde
 * sentido. "Outro" existe para o caso que não cabe, e aí o texto livre é
 * obrigatório — mas fica identificado como exceção, não como categoria nova.
 */
export const MOTIVOS_DE_PERDA = [
  'Preço',
  'Prazo de entrega',
  'Concorrência',
  'Sem orçamento',
  'Sem resposta do cliente',
  'Produto não atende',
  'Decisão interna do cliente',
  'Comprou de outro fornecedor',
  'Outro',
] as const;

export type MotivoDePerda = (typeof MOTIVOS_DE_PERDA)[number];

/** `Concorrência` e `Comprou de outro fornecedor` pedem o nome de quem levou. */
const MOTIVOS_QUE_PEDEM_CONCORRENTE: readonly string[] = [
  'Concorrência',
  'Comprou de outro fornecedor',
];

export function pedeConcorrente(motivo: string): boolean {
  return MOTIVOS_QUE_PEDEM_CONCORRENTE.includes(motivo);
}

export function pedeDetalhe(motivo: string): boolean {
  return motivo === 'Outro';
}

export interface RegistroDePerda {
  motivo: string;
  /** Obrigatório quando o motivo é "Outro". */
  detalhe?: string;
  /** Obrigatório quando o motivo cita concorrente. */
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

  if (!MOTIVOS_DE_PERDA.includes(r.motivo as MotivoDePerda)) {
    erros.motivo = 'Escolha um motivo.';
  }
  if (pedeDetalhe(r.motivo) && limpo(r.detalhe).length < 3) {
    erros.detalhe = 'Descreva o motivo em pelo menos 3 caracteres.';
  }
  if (pedeConcorrente(r.motivo) && limpo(r.concorrente).length < 2) {
    erros.concorrente = 'Informe o concorrente que levou o negócio.';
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
 *    campo por onde a matriz agrupa. Quando o motivo é "Outro", o texto livre
 *    vai para `notes`, não para `loss_reason`, para não criar categoria nova.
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
  const concorrente = pedeConcorrente(motivo) ? limpo(r.concorrente) : '';
  const detalhe = pedeDetalhe(motivo) ? limpo(r.detalhe) : '';
  const observacao = limpo(r.observacao);

  const partes = [`Perda registrada — motivo: ${motivo}.`];
  if (detalhe) partes.push(`Detalhe: ${detalhe}.`);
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
