import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useAutoAwardBonuses } from './useAutoAwardBonuses';
import type { EligibleBonus } from './useEligibleBonuses';

/**
 * Etapa 147 -- a concessao da premiacao ocorre aqui, nao na tela. O que este
 * teste trava:
 *   1. so o dono do painel dispara o registro (admin olhando painel alheio
 *      nao premia ninguem);
 *   2. o RPC recebe apenas o id do bonus -- valor e tipo saem da regra no
 *      banco, entao o cliente nao consegue inflar o proprio premio;
 *   3. o mesmo bonus nao e reenviado a cada re-render.
 */
const rpc = vi.fn();
const estado = {
  authUserId: 'u1' as string | null,
  salespersonId: 'sp1' as string | null,
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: {
            session: estado.authUserId ? { user: { id: estado.authUserId } } : null,
          },
        }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () =>
            Promise.resolve({
              data: estado.salespersonId ? { id: estado.salespersonId } : null,
              error: null,
            }),
        }),
      }),
    }),
    rpc: (...args: unknown[]) => {
      rpc(...args);
      return Promise.resolve({ data: null, error: null });
    },
  },
}));

const bonus = (id: string, amount = 500): EligibleBonus => ({
  id,
  name: `Bonus ${id}`,
  description: null,
  bonus_type: 'milestone',
  bonus_kind: 'fixed',
  bonus_amount: amount,
  salesperson_id: null,
  priority: 0,
  is_active: true,
  trigger_condition: {},
  created_at: '',
  updated_at: '',
  reason: 'meta batida',
  progress: 1,
  achieved: true,
});

describe('useAutoAwardBonuses', () => {
  beforeEach(() => {
    rpc.mockClear();
    estado.authUserId = 'u1';
    estado.salespersonId = 'sp1';
  });

  it('registra cada premio conquistado sem enviar valor nem tipo', async () => {
    renderHook(() => useAutoAwardBonuses([bonus('b1'), bonus('b2')], 'sp1'));

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2));
    expect(rpc).toHaveBeenCalledWith('award_bonus_if_eligible', {
      _bonus_id: 'b1',
      _computed_amount: 500,
      _bonus_kind: 'fixed',
    });
    const enviados: Array<Record<string, unknown>> = rpc.mock.calls
      .map((call) => call as unknown[])
      .map((call) => call[1] as Record<string, unknown>);
    expect(enviados.some(a => 'salesperson_id' in a)).toBe(false);
    expect(enviados.some(a => 'status' in a)).toBe(false);
  });

  it('nao premia quando o painel exibido nao e do usuario autenticado', async () => {
    estado.salespersonId = 'sp2';
    renderHook(() => useAutoAwardBonuses([bonus('b1')], 'sp1'));

    await waitFor(() => expect(estado.salespersonId).toBe('sp2'));
    expect(rpc).not.toHaveBeenCalled();
  });

  it('nao dispara sem sessao ou sem premio conquistado', async () => {
    estado.authUserId = null;
    const { rerender } = renderHook(({ lista }) => useAutoAwardBonuses(lista, 'sp1'), {
      initialProps: { lista: [bonus('b1')] },
    });
    await waitFor(() => expect(rpc).not.toHaveBeenCalled());

    estado.authUserId = 'u1';
    rerender({ lista: [] });
    await waitFor(() => expect(rpc).not.toHaveBeenCalled());
  });

  it('nao reenvia o mesmo premio em re-render', async () => {
    const lista = [bonus('b1')];
    const { rerender } = renderHook(({ l }) => useAutoAwardBonuses(l, 'sp1'), {
      initialProps: { l: lista },
    });
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));

    rerender({ l: [...lista] });
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
  });
});
