import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  salespeople: { data: null as unknown, error: null as { message: string } | null },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => Promise.resolve(estado.salespeople),
      }),
    }),
    channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
    removeChannel: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: null }),
}));

vi.mock('@/hooks/gamification/useLevelUpCelebration', () => ({
  useLevelUpCelebration: () => ({
    triggerLevelUp: vi.fn(),
    triggerStreakMilestone: vi.fn(),
  }),
}));

vi.mock('./LevelUpOverlay', () => ({
  LevelUpOverlay: () => null,
  StreakMilestoneOverlay: () => null,
}));

vi.mock('./VictoryOverlay', () => ({ VictoryOverlay: () => null }));

import { CelebrationOverlayProvider } from './CelebrationOverlayProvider';

describe('CelebrationOverlayProvider', () => {
  beforeEach(() => {
    estado.salespeople = { data: null, error: null };
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('registra a falha de leitura dos nomes de vendedor em vez de descartar em silêncio', async () => {
    estado.salespeople = { data: null, error: { message: 'boom' } };

    render(<CelebrationOverlayProvider />);

    await waitFor(() =>
      expect(console.error).toHaveBeenCalledWith(
        'Erro ao carregar nomes de vendedores para celebração:',
        { message: 'boom' }
      )
    );
  });

  it('não registra erro quando a leitura responde normalmente', async () => {
    estado.salespeople = { data: [{ id: 'sp1', name: 'Ana' }], error: null };

    render(<CelebrationOverlayProvider />);

    await new Promise(resolve => setTimeout(resolve, 0));
    expect(console.error).not.toHaveBeenCalled();
  });
});
