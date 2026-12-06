import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estadoDoBi: { isError: boolean; data: unknown } = {
  isError: true,
  data: undefined,
};

vi.mock('@/hooks/bi/useBIGestor', () => ({
  useBIGestor: () => ({
    data: estadoDoBi.data,
    isLoading: false,
    isError: estadoDoBi.isError,
    refetch: vi.fn(),
  }),
}));

// Secoes pesadas do painel (consultas proprias, realtime, graficos) ficam de
// fora: o teste olha so o branch de falha de leitura da pagina.
vi.mock('@/components/bi/BIVendasMacro', () => ({ BIVendasMacro: () => null }));
vi.mock('@/components/bi/BITopClientsSection', () => ({
  BITopClientsSection: () => null,
}));
vi.mock('@/components/bi/BISalesInsights', () => ({ BISalesInsights: () => null }));
vi.mock('@/components/bi/BIGestorTeamSection', () => ({
  BIGestorTeamSection: () => null,
}));
vi.mock('@/components/bi/ChurnTaskCompletionCard', () => ({
  ChurnTaskCompletionCard: () => null,
}));
vi.mock('@/components/bi/ChurnOverdueRankingCard', () => ({
  ChurnOverdueRankingCard: () => null,
}));
vi.mock('@/components/bi/MarkupOverviewCard', () => ({
  MarkupOverviewCard: () => null,
}));
vi.mock('@/components/bi/CriticalMarkupAlertCard', () => ({
  CriticalMarkupAlertCard: () => null,
}));
vi.mock('@/components/conversational/CriticalMomentsFeed', () => ({
  CriticalMomentsFeed: () => null,
}));
vi.mock('@/components/common/LazyVisible', () => ({
  LazyVisible: () => null,
}));
vi.mock('@/components/bi/charts/AbcPieChart', () => ({
  default: () => null,
  ABC_COLORS: { A: '#000', B: '#111', C: '#222' },
}));

const { default: BIGestor } = await import('./BIGestor');

function renderPagina() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <BIGestor />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('BIGestor', () => {
  beforeEach(() => {
    estadoDoBi.isError = true;
    estadoDoBi.data = undefined;
  });

  it('falha de leitura nao vira painel zerado', () => {
    renderPagina();
    expect(
      screen.getByText('Não foi possível carregar o BI do time')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'A leitura falhou agora. Os números não são zero — não foram lidos.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('sem falha nao mostra o bloco de erro', () => {
    estadoDoBi.isError = false;
    renderPagina();
    expect(
      screen.queryByText('Não foi possível carregar o BI do time')
    ).not.toBeInTheDocument();
  });

  it('mostra a taxa de conversao por mes que o servico devolve', () => {
    estadoDoBi.isError = false;
    estadoDoBi.data = {
      dealsByStage: [],
      salespeoplePerformance: [],
      topPerformers: [],
      underperformers: [],
      revenueByMonth: [],
      conversionByMonth: [
        { month: 'Oct/26', rate: 50 },
        { month: 'Nov/26', rate: 25 },
      ],
      dealsBySource: [],
      abcClients: [],
    };
    renderPagina();

    // A tela existe e mostra o numero real: antes o payload trazia rate 0
    // fixo e nenhuma tela lia o campo.
    expect(screen.getByText('Taxa de Conversão por Mês (6 meses)')).toBeInTheDocument();
    expect(screen.getByText('Oct/26')).toBeInTheDocument();
    expect(screen.getByText('50.0%')).toBeInTheDocument();
    expect(screen.getByText('25.0%')).toBeInTheDocument();
  });
});
