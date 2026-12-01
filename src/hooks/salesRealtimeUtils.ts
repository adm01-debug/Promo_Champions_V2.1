import { supabase } from '@/integrations/supabase/client';
import {
  calculateLevelFromXP,
  getLevelInfo,
} from '@/hooks/gamification/useSalespersonXP';
import { toast } from 'sonner';

export const RANK_TITLES = {
  1: { title: 'Lenda', emoji: '👑', color: 'text-rank-gold' },
  2: { title: 'Elite', emoji: '⚔️', color: 'text-rank-silver' },
  3: { title: 'Veterano', emoji: '🏆', color: 'text-rank-bronze' },
};

export function getRankTitle(rank: number) {
  return RANK_TITLES[rank as keyof typeof RANK_TITLES] || null;
}

export async function triggerConfetti(saleAmount: number) {
  const confetti = (await import('canvas-confetti')).default;

  let intensity = 1;
  if (saleAmount >= 20000) intensity = 3;
  else if (saleAmount >= 5000) intensity = 2;
  else if (saleAmount >= 1000) intensity = 1.5;

  const count = Math.floor(150 * intensity);
  const defaults = { origin: { y: 0.7 }, zIndex: 9999 };

  confetti({
    ...defaults,
    particleCount: Math.floor(count * 0.25),
    spread: 26 * intensity,
    startVelocity: 55,
    origin: { x: 0.2, y: 0.7 },
  });
  confetti({
    ...defaults,
    particleCount: Math.floor(count * 0.2),
    spread: 60 * intensity,
    origin: { x: 0.5, y: 0.7 },
  });
  confetti({
    ...defaults,
    particleCount: Math.floor(count * 0.35),
    spread: 100 * intensity,
    decay: 0.91,
    scalar: 0.8,
    origin: { x: 0.8, y: 0.7 },
  });
  confetti({
    ...defaults,
    particleCount: Math.floor(count * 0.1),
    spread: 120,
    startVelocity: 25,
    decay: 0.92,
    scalar: 1.2,
    origin: { x: 0.5, y: 0.6 },
  });

  if (saleAmount >= 20000) {
    setTimeout(
      () =>
        confetti({
          particleCount: 100,
          spread: 180,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#FFD700', '#FFA500', '#FF6347'],
          zIndex: 9999,
        }),
      300
    );
    setTimeout(() => {
      confetti({
        particleCount: 80,
        spread: 160,
        origin: { x: 0.3, y: 0.6 },
        zIndex: 9999,
      });
      confetti({
        particleCount: 80,
        spread: 160,
        origin: { x: 0.7, y: 0.6 },
        zIndex: 9999,
      });
    }, 600);
  }
}

/**
 * Recupera o resultado quando o XP JÁ foi creditado por outro caminho.
 *
 * Com o gatilho de servidor (migration 20261201200000) o crédito acontece na
 * mesma transação do INSERT da venda, então a chamada do navegador chega depois
 * e a RPC responde `already_awarded` — sem valor de XP e sem informação de
 * nível. Antes desta função, isso fazia `awardSaleXP` devolver null, o toast
 * perder o "+N XP" e a animação de subida de nível nunca disparar: eu teria
 * consertado o servidor tirando uma funcionalidade da tela.
 *
 * Então lê a verdade do banco: o XP desta venda está em `xp_history`
 * (source_type='sale', source_id=saleId, única por venda) e o total está em
 * `salesperson_xp`. O nível anterior sai de (total - XP desta venda), que é
 * exato quando este crédito é o mais recente — é o caso, porque a chamada
 * acontece milissegundos depois do INSERT.
 */
async function recuperaCreditoJaFeito(saleId: string): Promise<{
  leveledUp: boolean;
  newLevel: number;
  previousLevel: number;
  xpAwarded: number;
} | null> {
  const { data: credito } = await supabase
    .from('xp_history')
    .select('xp_amount, salesperson_id')
    .eq('source_type', 'sale')
    .eq('source_id', saleId)
    .maybeSingle();
  if (!credito || !credito.salesperson_id) return null;

  const { data: totais } = await supabase
    .from('salesperson_xp')
    .select('total_xp, current_level')
    .eq('salesperson_id', credito.salesperson_id)
    .maybeSingle();
  if (!totais) return null;

  const totalAtual = Number(totais.total_xp ?? 0);
  const xpDaVenda = Number(credito.xp_amount ?? 0);
  const nivelAtual = Number(totais.current_level ?? 1);
  const nivelAnterior = calculateLevelFromXP(Math.max(0, totalAtual - xpDaVenda)).level;

  return {
    leveledUp: nivelAtual > nivelAnterior,
    newLevel: nivelAtual,
    previousLevel: nivelAnterior,
    xpAwarded: xpDaVenda,
  };
}

export async function awardSaleXP(
  saleId: string,
  salespersonName: string
): Promise<{
  leveledUp: boolean;
  newLevel: number;
  previousLevel: number;
  xpAwarded: number;
} | null> {
  try {
    // O XP é derivado no servidor (amount da venda + xp.rewards do app_config)
    // e creditado uma única vez por sale_id — o cliente não envia valores.
    const { data, error } = await supabase.rpc(
      'award_sale_xp' as never,
      {
        p_sale_id: saleId,
      } as never
    );

    if (error) throw error;

    const result = data as {
      awarded: boolean;
      reason?: string;
      xp_awarded?: number;
      leveled_up?: boolean;
      new_level?: number;
      previous_level?: number;
    };

    // `already_awarded` = o gatilho de servidor creditou primeiro. Não é
    // "nada aconteceu": é "aconteceu antes de eu chegar". Os outros motivos
    // (sale_not_won, no_salesperson, no_xp) seguem devolvendo null.
    if (!result.awarded) {
      if (result.reason !== 'already_awarded') return null;
      const recuperado = await recuperaCreditoJaFeito(saleId);
      if (!recuperado) return null;
      if (recuperado.leveledUp) {
        const info = getLevelInfo(recuperado.newLevel);
        toast.success(
          `${info?.emoji ?? '🎉'} ${salespersonName} subiu para o nível ${recuperado.newLevel}!`,
          {
            description: info?.title ? `Novo título: ${info.title}` : undefined,
            duration: 6000,
          }
        );
      }
      return recuperado;
    }

    const newLevel = result.new_level ?? 1;

    if (result.leveled_up) {
      const newLevelInfo = getLevelInfo(newLevel);
      toast.success(
        `${newLevelInfo.emoji} ${salespersonName} subiu para o nível ${result.new_level}!`,
        {
          description: `Novo título: ${newLevelInfo.title}`,
          duration: 6000,
        }
      );
    }

    return {
      leveledUp: result.leveled_up ?? false,
      newLevel,
      previousLevel: result.previous_level ?? newLevel - (result.leveled_up ? 1 : 0),
      xpAwarded: result.xp_awarded ?? 0,
    };
  } catch (error) {
    console.error('Failed to award XP via RPC:', error);
    return null;
  }
}
