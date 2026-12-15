import { ActivityGoalProgress } from '@/hooks/activities/useActivityGoals';

type Atividade = keyof ActivityGoalProgress['goals'];

const ROTULOS: Record<Atividade, string> = {
  calls: 'ligações',
  emails: 'e-mails',
  meetings: 'reuniões',
  linkedin: 'contatos no LinkedIn',
  whatsapp: 'mensagens no WhatsApp',
};

export type ViradaDoDuelo = {
  atividade: Atividade;
  rotulo: string;
  quantidade: number;
};

/** Situacao do desafiante em relacao ao lider, pelo percentual geral do dia. */
export type SituacaoDoDuelo = 'atras' | 'empatado' | 'a_frente';

/**
 * Diz se o desafiante esta atras, empatado ou a frente.
 *
 * `viradaDoDuelo` devolve null tanto no empate quanto quando nenhuma meta
 * pendente fecha a diferenca; sem esta funcao o card tratava os dois casos
 * igual e dizia "precisa bater mais de uma meta" para quem ja estava empatado.
 */
export function situacaoDoDuelo(
  lider: ActivityGoalProgress,
  desafiante: ActivityGoalProgress
): SituacaoDoDuelo {
  const lacuna = lider.progress.overall - desafiante.progress.overall;
  if (!Number.isFinite(lacuna)) return 'atras';
  if (lacuna > 0) return 'atras';
  if (lacuna === 0) return 'empatado';
  return 'a_frente';
}

/**
 * Quantas atividades reais faltam ao segundo colocado para empatar o percentual
 * geral do primeiro, usando as metas e os lançamentos do dia. `overall` é a média
 * dos percentuais das metas ativas (useActivityGoals.ts:127-141), então cada
 * unidade de uma atividade vale (100 / meta) / nº de metas pontos.
 * Devolve a atividade pendente que fecha a diferença com o menor esforço, ou
 * null quando nenhuma meta pendente dá conta sozinha.
 */
export function viradaDoDuelo(
  lider: ActivityGoalProgress,
  desafiante: ActivityGoalProgress
): ViradaDoDuelo | null {
  const metasAtivas = (Object.keys(ROTULOS) as Atividade[]).filter(
    atividade => desafiante.goals[atividade] > 0
  );
  if (metasAtivas.length === 0) return null;

  const lacuna = lider.progress.overall - desafiante.progress.overall;
  if (!Number.isFinite(lacuna) || lacuna <= 0) return null;

  let melhor: ViradaDoDuelo | null = null;
  for (const atividade of metasAtivas) {
    const meta = desafiante.goals[atividade];
    const feito = desafiante.current[atividade];
    const restante = meta - feito;
    if (restante <= 0) continue;

    const pontosPorUnidade = 100 / meta / metasAtivas.length;
    if (restante * pontosPorUnidade < lacuna) continue;

    const quantidade = Math.ceil(lacuna / pontosPorUnidade);
    if (!melhor || quantidade < melhor.quantidade) {
      melhor = { atividade, rotulo: ROTULOS[atividade], quantidade };
    }
  }

  return melhor;
}
