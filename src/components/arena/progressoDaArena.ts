/**
 * Progressao exibida no card de atividade da arena.
 *
 * Nivel e XP sao derivados do progresso real das metas do vendedor
 * (ActivityGoalProgress.progress.overall, calculado em
 * useActivityGoals.ts). Antes o card tambem mostrava um selo de reacoes
 * com `Math.floor(Math.random() * 12)` e o texto fixo "+125 XP para o
 * Proximo Nivel": dois numeros que nao vinham de dado nenhum e mudavam a
 * cada carregamento da tela.
 */

/** Progresso utilizavel: nunca negativo, nunca NaN/Infinity. */
function progressoUtilizavel(progressoGeral: number): number {
  if (!Number.isFinite(progressoGeral)) return 0;
  if (progressoGeral < 0) return 0;
  return progressoGeral;
}

/** Nivel do vendedor: uma faixa a cada 10% de progresso das metas. */
export function nivelDoVendedor(progressoGeral: number): number {
  return Math.floor(progressoUtilizavel(progressoGeral) / 10) + 1;
}

/** XP acumulado dentro do nivel atual, de 0 a 100. */
export function xpNoNivel(progressoGeral: number): number {
  return (progressoUtilizavel(progressoGeral) % 10) * 10;
}

/** XP que falta para o proximo nivel, de 0 a 100. */
export function xpParaProximoNivel(progressoGeral: number): number {
  return 100 - xpNoNivel(progressoGeral);
}
