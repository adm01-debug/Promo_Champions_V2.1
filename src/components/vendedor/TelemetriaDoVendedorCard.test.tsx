import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));
const roleState = vi.hoisted(() => ({ gestor: false }));
const mutateMock = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdminOrManager: roleState.gestor }),
}));
vi.mock('@/hooks/produtores/useAtualizarProdutores', () => ({
  useAtualizarStatsDeCadencia: () => ({ mutate: mutateMock, isPending: false }),
  useCapturarTelemetria: () => ({ mutate: mutateMock, isPending: false }),
}));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  LineChart: () => <div data-testid="grafico" />,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: { from: (t: string) => criarClienteMock(estado.respostas).from(t) },
  };
});

import { TelemetriaDoVendedorCard } from './TelemetriaDoVendedorCard';

const renderCard = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TelemetriaDoVendedorCard salespersonId="sp1" />
    </QueryClientProvider>
  );

describe('TelemetriaDoVendedorCard', () => {
  beforeEach(() => {
    mutateMock.mockClear();
    estado.respostas = {};
  });

  it('gestor captura a telemetria na hora; vendedor não vê o botão', async () => {
    roleState.gestor = false;
    const { unmount } = renderCard();
    await screen.findByText(/Sem telemetria registrada/);
    expect(screen.queryByText('Capturar agora')).toBeNull();
    unmount();
    roleState.gestor = true;
    renderCard();
    fireEvent.click(await screen.findByText('Capturar agora'));
    expect(mutateMock).toHaveBeenCalledTimes(1);
    roleState.gestor = false;
  });

  it('vazio', async () => {
    renderCard();
    expect(await screen.findByText(/Sem telemetria registrada/)).toBeInTheDocument();
  });

  it('mostra último valor e variação da métrica', async () => {
    estado.respostas.salesperson_performance_telemetry = {
      data: [
        {
          id: '1',
          metric_type: 'ligacoes_dia',
          metric_value: 8,
          captured_at: '2026-12-01T10:00:00Z',
        },
        {
          id: '2',
          metric_type: 'ligacoes_dia',
          metric_value: 12,
          captured_at: '2026-12-02T10:00:00Z',
        },
      ],
      error: null,
    };
    renderCard();
    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText(/\+4 vs\. leitura anterior/)).toBeInTheDocument();
    expect(screen.getByTestId('grafico')).toBeInTheDocument();
  });

  it('erro', async () => {
    estado.respostas.salesperson_performance_telemetry = {
      data: null,
      error: { message: 'boom' },
    };
    renderCard();
    expect(
      await screen.findByText(/Não foi possível carregar a telemetria/)
    ).toBeInTheDocument();
  });
});
