/**
 * Troca o conteúdo de uma tabela SÓ quando há linha nova para pôr no lugar.
 *
 * O código antigo apagava `win_loss_insights` sem condição e inseria só
 * `if (insights.length)`. Como a geração de insights devolve lista vazia em
 * quatro caminhos (sem chave de IA, sem padrões, erro na chamada, IA sem
 * conteúdo), toda falha terminava com a tabela ZERADA e a resposta `ok: true`.
 *
 * Medido no banco oficial em 01/12/2026: `win_loss_insights` com **0 linhas**,
 * `win_loss_patterns` com 4 linhas gravadas na mesma execução (14/08 11:10:04)
 * e 500 análises em `win_loss_analyses` — prova de que a função rodou, salvou
 * os padrões e esvaziou os insights. Quatro telas dependem dessa tabela:
 * ActionableInsightsPanel, useInsightsImpact, useInsightAssignment e
 * useWinLoss.
 *
 * O erro de delete/insert também era ignorado: nenhuma das duas chamadas
 * conferia `error`, então uma falha de escrita passava como sucesso.
 *
 * O IO entra por parâmetro para o invariante ser testável sem banco: com lista
 * vazia, `apagarTudo` NÃO pode ser chamado.
 */
export interface IoSubstituicao<T> {
  apagarTudo: () => Promise<{ error: unknown }>;
  inserir: (linhas: readonly T[]) => Promise<{ error: unknown }>;
}

export type ResultadoSubstituicao =
  | "substituido"
  | "mantido_sem_conteudo_novo";

export async function substituiSeTiverConteudo<T>(
  linhas: readonly T[],
  io: IoSubstituicao<T>,
): Promise<ResultadoSubstituicao> {
  if (linhas.length === 0) return "mantido_sem_conteudo_novo";

  const { error: errDelete } = await io.apagarTudo();
  if (errDelete) throw errDelete;

  const { error: errInsert } = await io.inserir(linhas);
  if (errInsert) throw errInsert;

  return "substituido";
}
