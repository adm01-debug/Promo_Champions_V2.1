import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estadoDoLog: { isError: boolean; data: unknown[] } = {
  isError: true,
  data: [],
};

vi.mock('@/hooks/activities/useActivities', () => ({
  useRecentActivities: () => ({
    data: estadoDoLog.data,
    isLoading: false,
    isError: estadoDoLog.isError,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/hooks/sales/useSalespeople', () => ({
  useSalespeople: () => ({ data: [], isLoading: false }),
}));
vi.mock('./ActivityItemRow', () => ({
  ActivityItemRow: () => null,
}));
vi.mock('./ActivityStatsCharts', () => ({
  ActivityStatsCharts: () => null,
}));

const renderizar = async () => {
  const { ActivityList } = await import('./ActivityList');
  return render(<ActivityList />);
};

describe('ActivityList', () => {
  beforeEach(() => {
    estadoDoLog.isError = true;
    estadoDoLog.data = [];
  });

  it('falha de leitura nao aparece como log vazio', async () => {
    await renderizar();

    expect(
      screen.getByText('Não foi possível carregar o log de atividades')
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
    // Se este texto aparecer, o SDR conclui que nao registrou nada e registra
    // de novo as ligacoes do dia.
    expect(screen.queryByText('Nenhuma atividade registrada')).toBeNull();
  });

  it('log realmente vazio continua mostrando "Nenhuma atividade registrada"', async () => {
    estadoDoLog.isError = false;
    await renderizar();

    expect(screen.getByText('Nenhuma atividade registrada')).toBeTruthy();
    expect(
      screen.queryByText('Não foi possível carregar o log de atividades')
    ).toBeNull();
  });
});
