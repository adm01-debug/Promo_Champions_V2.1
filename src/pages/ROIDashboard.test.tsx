import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

const estado = {
  isError: false,
  comissao: { semRegra: 0, total: 3, falhou: false },
};

const resumoVazio = {
  totalRevenue: 0,
  totalCosts: 0,
  overallROI: 0,
  avgCAC: 0,
  avgLTV: 0,
  avgPayback: 0,
  bestPerformer: null,
  worstPerformer: null,
};

const resumoCheio = {
  totalRevenue: 100000,
  totalCosts: 40000,
  overallROI: 150,
  avgCAC: 4000,
  avgLTV: 25000,
  avgPayback: 30,
  bestPerformer: null,
  worstPerformer: null,
};

vi.mock('@/hooks/dashboard/useROIDashboard', () => ({
  useROIDashboard: () => ({
    roiData: [],
    summary: estado.isError ? resumoVazio : resumoCheio,
    assumptions: { baseSalaryMonthly: 3500, ltvRepeatFactor: 2.5, fromConfig: true },
    isLoading: false,
    isError: estado.isError,
    comissao: estado.comissao,
    refetch: vi.fn(),
    premissas: {
      premissas: { salarioBaseMensal: 3500, multiplicadorLtv: 2.5 },
      origemSalario: 'padrao',
      origemLtv: 'padrao',
    },
  }),
}));

vi.mock('@/components/roi/ROIRankingList', () => ({
  ROIRankingList: () => <div data-testid="ranking" />,
}));

describe('ROIDashboard', () => {
  beforeEach(() => {
    estado.isError = false;
    estado.comissao = { semRegra: 0, total: 3, falhou: false };
  });

  it('falha de leitura avisa em vez de mostrar ROI zerado', async () => {
    estado.isError = true;
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(screen.getByText(/Não foi possível carregar o ROI/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tentar novamente/i })).toBeInTheDocument();
    // O painel de numeros nao pode aparecer junto com o aviso de falha.
    expect(screen.queryByTestId('ranking')).not.toBeInTheDocument();
  });

  it('sucesso mostra o painel de ROI', async () => {
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(
      screen.queryByText(/Não foi possível carregar o ROI/i)
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('ranking')).toBeInTheDocument();
  });

  it('nao avisa nada quando toda comissao veio da regra vigente', async () => {
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(screen.queryByTestId('roi-aviso-comissao')).not.toBeInTheDocument();
  });

  it('avisa quais vendedores entraram com a taxa do cadastro, nao com a regra', async () => {
    estado.comissao = { semRegra: 2, total: 3, falhou: false };
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    const aviso = screen.getByTestId('roi-aviso-comissao');
    expect(aviso).toHaveTextContent(/regra vigente em 1 de 3 vendedores/i);
    expect(aviso).toHaveTextContent(/2 sem regra ativa/i);
  });

  it('falha ao ler a regra de comissao avisa sem zerar a tela', async () => {
    estado.comissao = { semRegra: 3, total: 3, falhou: true };
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(screen.getByTestId('roi-aviso-comissao')).toHaveTextContent(
      /Não foi possível ler a regra de comissão vigente/i
    );
    expect(screen.getByTestId('ranking')).toBeInTheDocument();
  });

  it('mostra em que premissa o ROI se apoia', async () => {
    const { default: Page } = await import('./ROIDashboard');
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Page />
        </MemoryRouter>
      </HelmetProvider>
    );
    const premissas = screen.getByTestId('roi-premissas');
    expect(premissas).toHaveTextContent(/R\$\s?3\.500/);
    expect(premissas).toHaveTextContent(/x 2,5/);
    expect(premissas).toHaveTextContent(/padrao do sistema/);
  });
});
