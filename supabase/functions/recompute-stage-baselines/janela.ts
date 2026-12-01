// A amostra de um baseline de estágio é uma DURAÇÃO. Filtrar a janela por
// `entered_at` — como era até aqui — exclui justamente as transições longas:
// um estágio que começou há 120 dias e terminou ontem ficava fora da janela de
// 90 dias, e quanto mais tempo o negócio demora, mais garantido é que a amostra
// some. Medido em 01/12/2026 no banco oficial (usyxfpqlsspldubptrdl): 472
// transições fechadas, ZERO dentro da janela por `entered_at` e 172 por
// `exited_at`. Daí a tabela stage_velocity_baselines vazia e, em cascata, zero
// alerta de negócio travado (detect-stuck-deals descarta o estágio sem p75).
//
// A janela é escolhida POR ESTÁGIO: cada um usa a mais recente que tenha
// amostra. Uma janela global cairia no mesmo buraco — em 01/12 'proposal' tinha
// 86 amostras em 90 dias e 'pending' nenhuma; janela única serve a um estágio e
// esvazia o outro. `sample_size` na tabela continua sendo o sinal de quanta
// evidência sustenta cada linha.

/** Janelas tentadas em ordem; `null` = todo o histórico disponível. */
export const JANELAS_DIAS: readonly (number | null)[] = [90, 180, 365, null];

const MS_POR_DIA = 86_400_000;

export interface AmostraSelecionada<T> {
  /** Janela efetivamente usada, em dias; `null` = histórico inteiro. */
  janelaDias: number | null;
  usadas: T[];
}

/**
 * Devolve as amostras da janela mais recente que não esteja vazia.
 * Amostra sem `exited_at` utilizável é descartada (não há duração confiável).
 */
export function selecionaAmostra<T extends { exited_at?: string | null }>(
  amostras: readonly T[],
  agoraMs: number
): AmostraSelecionada<T> {
  for (const dias of JANELAS_DIAS) {
    const usadas = amostras.filter(a => {
      const saida = a.exited_at ? new Date(a.exited_at).getTime() : Number.NaN;
      if (!Number.isFinite(saida)) return false;
      return dias === null || agoraMs - saida <= dias * MS_POR_DIA;
    });
    if (usadas.length) return { janelaDias: dias, usadas };
  }
  return { janelaDias: null, usadas: [] };
}
