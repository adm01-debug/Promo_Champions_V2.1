import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estadoDasEstatisticas: { isError: boolean; data: unknown } = {
  isError: true,
  data: undefined,
};

const estatisticasVazias = {
  total: 0,
  totalToday: 0,
  callsToday: 0,
  emailsToday: 0,
  meetingsToday: 0,
  linkedinToday: 0,
  whatsappToday: 0,
  notesToday: 0,
  connectedToday: 0,
  scheduledToday: 0,
  avgDuration: 0,
  byType: {},
  byOutcome: {},
  byTypeOutcome: {},
};

vi.mock('@/hooks/activities/useActivities', () => ({
  useActivityStats: () => ({
    data: estadoDasEstatisticas.data,
    isLoading: false,
    isError: estadoDasEstatisticas.isError,
    refetch: vi.fn(),
  }),
  useActivityGoals: () => ({ data: null, isLoading: false }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp-1' } }),
}));
// ActivityEffectiveness compara as taxas com os limiares de sdr_alert_configs.
// Aqui o foco é a falha de leitura das estatísticas, então os limiares entram
// como "ainda carregando" e nenhuma taxa é marcada como fora do limite.
vi.mock('@/hooks/activities/useSDRAlertConfigs', () => ({
  useSDRAlertConfigs: () => ({
    configs: {
      rejection_rate: { active: true, threshold: 40 },
      no_answer_rate: { active: true, threshold: 60 },
      low_activity: { active: false, threshold: 20 },
    },
    isLoading: true,
    isError: false,
    refetch: vi.fn(),
    salvar: { mutateAsync: vi.fn() },
  }),
}));

describe('paineis de atividade na falha de leitura', () => {
  beforeEach(() => {
    estadoDasEstatisticas.isError = true;
    estadoDasEstatisticas.data = undefined;
  });

  it('ActivityStats nao mostra contador zerado quando a leitura falha', async () => {
    const { ActivityStats } = await import('./ActivityStats');
    render(<ActivityStats />);

    expect(screen.getByText('Não foi possível carregar os números de hoje')).toBeTruthy();
    expect(screen.queryByText('Total Hoje')).toBeNull();
  });

  it('ActivityEffectiveness nao mostra taxa 0,0% quando a leitura falha', async () => {
    const { ActivityEffectiveness } = await import('./ActivityEffectiveness');
    render(<ActivityEffectiveness />);

    expect(screen.getByText('Não foi possível carregar a efetividade')).toBeTruthy();
    expect(screen.queryByText('Taxa de Conexão')).toBeNull();
    expect(screen.queryByText('0.0%')).toBeNull();
  });

  it('ActivityChannelEffectiveness avisa em vez de desaparecer da tela', async () => {
    const { ActivityChannelEffectiveness } =
      await import('./ActivityChannelEffectiveness');
    const { container } = render(<ActivityChannelEffectiveness />);

    // Antes a falha caia em `if (!stats) return null`: nada era renderizado.
    expect(container.firstChild).not.toBeNull();
    expect(
      screen.getByText('Não foi possível carregar a efetividade por canal')
    ).toBeTruthy();
  });

  it('com dados reais os paineis seguem mostrando as metricas', async () => {
    estadoDasEstatisticas.isError = false;
    estadoDasEstatisticas.data = estatisticasVazias;

    const { ActivityEffectiveness } = await import('./ActivityEffectiveness');
    render(<ActivityEffectiveness />);

    expect(screen.getByText('Taxa de Conexão')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar a efetividade')).toBeNull();
  });
});
