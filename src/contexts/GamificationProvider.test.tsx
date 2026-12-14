import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GamificationProvider } from './GamificationProvider';
import { useGamificationSafe } from './GamificationContext';

const toasts = vi.hoisted(() => ({
  xp: vi.fn(),
  coins: vi.fn(),
  achievement: vi.fn(),
  levelUp: vi.fn(),
  streak: vi.fn(),
  reward: vi.fn(),
  quest: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
  custom: vi.fn(),
}));

vi.mock('@/components/ui/gamified-toast', () => ({ gamifiedToast: toasts }));

type ApiDoContexto = NonNullable<ReturnType<typeof useGamificationSafe>>;

function montar() {
  let api: ApiDoContexto | null = null;
  function Consumidor() {
    api = useGamificationSafe();
    return null;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <GamificationProvider>
        <Consumidor />
      </GamificationProvider>
    </QueryClientProvider>
  );
  return { api: api as ApiDoContexto | null, invalidate };
}

describe('GamificationProvider', () => {
  beforeEach(() => {
    for (const fn of Object.values(toasts)) fn.mockClear();
  });

  it('avisa o XP ganho e recarrega o progresso', () => {
    const { api, invalidate } = montar();
    act(() => api!.rewardXP(50, 'Desafio diario resgatado'));

    expect(toasts.xp).toHaveBeenCalledWith(50, 'Desafio diario resgatado');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['salesperson-xp'] });
  });

  it('ignora XP zero ou invalido', () => {
    const { api, invalidate } = montar();
    act(() => api!.rewardXP(0));
    act(() => api!.rewardXP(Number.NaN));

    expect(toasts.xp).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('nao celebra quando o nivel nao subiu', () => {
    const { api } = montar();
    act(() => api!.celebrateLevelUp(4, 4));

    expect(toasts.levelUp).not.toHaveBeenCalled();
  });

  it('celebra o novo nivel e anuncia a recompensa', () => {
    const { api } = montar();
    act(() => api!.celebrateLevelUp(2, 3, { title: 'Vendedor de Elite' }));

    expect(toasts.levelUp).toHaveBeenCalledWith(3);
    expect(toasts.reward).toHaveBeenCalledWith('Vendedor de Elite');
  });

  it('usa o toast de missao ao completar desafio', () => {
    const { api } = montar();
    act(() => api!.completeQuest('Fechar 3 vendas', 'Missao do dia'));

    expect(toasts.quest).toHaveBeenCalledWith('Fechar 3 vendas', 'Missao do dia');
  });

  it('expoe o gamified-toast como api de toast', () => {
    const { api } = montar();
    expect(api!.toast).toBe(toasts);
  });
});
