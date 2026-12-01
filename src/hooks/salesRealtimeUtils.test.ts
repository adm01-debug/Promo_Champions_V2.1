import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError } from '@/test/consoleGuard';

/**
 * O que estes casos travam: com o gatilho de servidor (migration
 * 20261201200000) o XP é creditado na mesma transação do INSERT da venda, e a
 * chamada do navegador chega depois — a RPC responde `already_awarded`, sem
 * valor de XP e sem nível.
 *
 * Antes da recuperação, `awardSaleXP` devolvia null nesse caso, o toast perdia
 * o "+N XP" e a animação de subida de nível nunca disparava: consertar o
 * servidor custaria uma funcionalidade da tela.
 */

/** Resposta da RPC award_sale_xp neste teste. */
let respostaRpc: Record<string, unknown> = {};
/** Linha de xp_history desta venda (null = não encontrada). */
let creditoNoHistorico: Record<string, unknown> | null = null;
/** Totais em salesperson_xp (null = sem linha). */
let totaisDoVendedor: Record<string, unknown> | null = null;

vi.mock('@/integrations/supabase/client', () => {
  const builder = (tabela: string) => {
    const q = {
      select: () => q,
      eq: () => q,
      maybeSingle: () =>
        Promise.resolve({
          data: tabela === 'xp_history' ? creditoNoHistorico : totaisDoVendedor,
          error: null,
        }),
    };
    return q;
  };
  return {
    supabase: {
      rpc: () => Promise.resolve({ data: respostaRpc, error: null }),
      from: (tabela: string) => builder(tabela),
    },
  };
});

const sucesso = vi.fn();
vi.mock('sonner', () => ({ toast: { success: sucesso, error: vi.fn() } }));

const { awardSaleXP } = await import('./salesRealtimeUtils');

describe('awardSaleXP quando o servidor creditou primeiro', () => {
  beforeEach(() => {
    sucesso.mockClear();
    respostaRpc = { awarded: false, reason: 'already_awarded', xp_awarded: 0 };
    creditoNoHistorico = { xp_amount: 150, salesperson_id: 'sp-1' };
    totaisDoVendedor = { total_xp: 260, current_level: 3 };
  });

  it('recupera o XP da venda em vez de devolver null', async () => {
    const r = await awardSaleXP('venda-1', 'Ana');
    expect(r?.xpAwarded).toBe(150);
  });

  it('detecta a subida de nível pelo total menos o XP desta venda', async () => {
    // 260 XP = nível 3; 260-150 = 110 XP = nível 2. Subiu.
    const r = await awardSaleXP('venda-1', 'Ana');
    expect(r).toMatchObject({ leveledUp: true, previousLevel: 2, newLevel: 3 });
    expect(sucesso).toHaveBeenCalled();
  });

  it('não inventa subida de nível quando o crédito não cruzou limiar', async () => {
    creditoNoHistorico = { xp_amount: 10, salesperson_id: 'sp-1' };
    totaisDoVendedor = { total_xp: 260, current_level: 3 };
    const r = await awardSaleXP('venda-1', 'Ana');
    expect(r).toMatchObject({ leveledUp: false, previousLevel: 3, newLevel: 3 });
    expect(sucesso).not.toHaveBeenCalled();
  });

  it('devolve null quando não há crédito no histórico', async () => {
    creditoNoHistorico = null;
    expect(await awardSaleXP('venda-1', 'Ana')).toBeNull();
  });

  it('não tenta recuperar quando o motivo não é already_awarded', async () => {
    respostaRpc = { awarded: false, reason: 'sale_not_won' };
    creditoNoHistorico = { xp_amount: 999, salesperson_id: 'sp-1' };
    expect(await awardSaleXP('venda-1', 'Ana')).toBeNull();
  });

  it('o caminho normal (awarded) continua valendo', async () => {
    respostaRpc = {
      awarded: true,
      xp_awarded: 50,
      leveled_up: false,
      new_level: 2,
      previous_level: 2,
    };
    const r = await awardSaleXP('venda-1', 'Ana');
    expect(r).toMatchObject({ xpAwarded: 50, leveledUp: false, newLevel: 2 });
  });

  it('erro da RPC não estoura para o chamador', async () => {
    allowConsoleError('awardSaleXP');
    respostaRpc = {};
    creditoNoHistorico = null;
    expect(await awardSaleXP('venda-1', 'Ana')).toBeNull();
  });
});
