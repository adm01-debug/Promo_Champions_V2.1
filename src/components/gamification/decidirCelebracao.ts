/**
 * Quando a tela PODE celebrar — e quando não pode.
 *
 * POR QUE ISSO EXISTE
 *
 * `CelebrationOverlayProvider` escutava UPDATE em `salesperson_xp` e decidia o
 * level-up com `calculateLevelFromXP(oldRecord.total_xp ?? 0)`. Dois defeitos:
 *
 * 1. `public.salesperson_xp` tem REPLICA IDENTITY `default` (medido em
 *    produção em 02/12/2026). Com isso o Realtime do Supabase manda em
 *    `payload.old` **somente a chave primária** — `total_xp` vem `undefined`.
 *    O `?? 0` transformava isso em "nível 1 antes", então a condição
 *    `novoNivel > nivelAntigo` era verdadeira em QUALQUER update de quem está
 *    acima do nível 1: o overlay de "LEVEL UP" em tela cheia disparava a cada
 *    ganho de XP, não ao subir de nível.
 * 2. O canal não tinha filtro de `salesperson_id`. O vendedor via o overlay
 *    de level-up dos COLEGAS, com o nome do colega.
 *
 * A migration 20261202160000 passa as duas tabelas para REPLICA IDENTITY FULL,
 * para `old` carregar os valores. Mas a decisão aqui **falha fechada**: sem o
 * valor antigo, não celebra. Assim a tela fica correta mesmo antes de a
 * migration ser aplicada, e volta a ficar correta se alguém reverter a
 * replica identity algum dia.
 *
 * Módulo puro, para ter teste próprio.
 */

export interface LinhaDeXP {
  total_xp?: number | null;
  salesperson_id?: string | null;
}

export interface LinhaDeStreak {
  current_streak?: number | null;
  salesperson_id?: string | null;
}

/** Marcos de sequência que merecem overlay, do maior para o menor. */
export const MARCOS_DE_STREAK = [
  { dias: 30, titulo: 'Mestre da Consistência', icone: '👑', xp: 1000 },
  { dias: 14, titulo: 'Duas Semanas de Fogo', icone: '🌟', xp: 400 },
  { dias: 7, titulo: 'Semana Perfeita', icone: '⚡', xp: 150 },
  { dias: 3, titulo: 'Iniciante Dedicado', icone: '🔥', xp: 50 },
] as const;

export type MarcoDeStreak = (typeof MARCOS_DE_STREAK)[number];

/** Número finito e não negativo, ou `null`. */
function numero(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
}

/**
 * Decide se houve subida de nível de verdade.
 *
 * `calcularNivel` é injetado para o módulo não depender do hook de XP (que
 * puxa react-query) e para o teste poder usar limiares simples.
 *
 * Devolve `null` — não celebra — quando:
 *  • falta o XP antigo ou o novo (é o caso do REPLICA IDENTITY default);
 *  • o XP não subiu;
 *  • o nível não mudou.
 */
export function decidirLevelUp(
  antes: LinhaDeXP | null | undefined,
  depois: LinhaDeXP | null | undefined,
  calcularNivel: (xp: number) => number
): { salespersonId: string; nivel: number } | null {
  if (!antes || !depois) return null;

  const xpAntes = numero(antes.total_xp);
  const xpDepois = numero(depois.total_xp);
  if (xpAntes === null || xpDepois === null) return null;
  if (xpDepois <= xpAntes) return null;

  const nivelAntes = calcularNivel(xpAntes);
  const nivelDepois = calcularNivel(xpDepois);
  if (nivelDepois <= nivelAntes) return null;

  const salespersonId = depois.salesperson_id ?? antes.salesperson_id ?? '';
  if (!salespersonId) return null;

  return { salespersonId, nivel: nivelDepois };
}

/**
 * Decide quanto XP o vendedor acabou de ganhar, para o aviso "+N XP".
 *
 * Mesma regra de falha fechada do level-up: sem o valor antigo (REPLICA
 * IDENTITY default) não avisa, porque não há como saber o ganho real.
 */
export function decidirGanhoDeXP(
  antes: LinhaDeXP | null | undefined,
  depois: LinhaDeXP | null | undefined
): { salespersonId: string; xp: number } | null {
  if (!antes || !depois) return null;

  const xpAntes = numero(antes.total_xp);
  const xpDepois = numero(depois.total_xp);
  if (xpAntes === null || xpDepois === null) return null;
  if (xpDepois <= xpAntes) return null;

  const salespersonId = depois.salesperson_id ?? antes.salesperson_id ?? '';
  if (!salespersonId) return null;

  return { salespersonId, xp: xpDepois - xpAntes };
}

/**
 * Decide se a sequência cruzou um marco neste update.
 *
 * Cruzou = o marco é menor ou igual à sequência nova E maior que a antiga. Sem
 * isso, cada venda de quem está em 10 dias de sequência recelebraria os marcos
 * de 3 e 7.
 *
 * `StreakMilestoneOverlay` e `triggerStreakMilestone` já existiam no
 * repositório e NUNCA eram chamados: o provider não assinava `sales_streaks` e
 * a tabela de marcos estava declarada com `_` de não usada. Este é o pedaço
 * que faltava para aquele overlay existir de fato.
 */
export function decidirMarcoDeStreak(
  antes: LinhaDeStreak | null | undefined,
  depois: LinhaDeStreak | null | undefined
): { salespersonId: string; dias: number; marco: MarcoDeStreak } | null {
  if (!antes || !depois) return null;

  const diasAntes = numero(antes.current_streak);
  const diasDepois = numero(depois.current_streak);
  if (diasAntes === null || diasDepois === null) return null;
  if (diasDepois <= diasAntes) return null;

  const marco = MARCOS_DE_STREAK.find(m => m.dias <= diasDepois && m.dias > diasAntes);
  if (!marco) return null;

  const salespersonId = depois.salesperson_id ?? antes.salesperson_id ?? '';
  if (!salespersonId) return null;

  return { salespersonId, dias: diasDepois, marco };
}
