import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountHealth } from '@/hooks/useCustomerSuccess';

const exportToCSV = vi.fn();
vi.mock('@/utils/csvExport', async () => {
  const real =
    await vi.importActual<typeof import('@/utils/csvExport')>('@/utils/csvExport');
  return {
    ...real,
    exportToCSV: (...args: unknown[]) => exportToCSV(...args),
  };
});

const gerarQbrMutate = vi.fn();
vi.mock('@/hooks/revenue/useRevenueIntelligenceHub', () => ({
  useGenerateQBR: () => ({ mutate: gerarQbrMutate, isPending: false }),
}));

const useCustomerSuccess = vi.fn();
vi.mock('@/hooks/useCustomerSuccess', () => ({
  useCustomerSuccess: () => useCustomerSuccess(),
}));

vi.mock('./ChurnRiskDetailDialog', () => ({
  ChurnRiskDetailDialog: () => null,
}));

import { CustomerSuccessHub } from './CustomerSuccessHub';

function conta(n: number, over: Partial<AccountHealth> = {}): AccountHealth {
  return {
    account_id: `acc-${n}`,
    account_name: `Conta ${n}`,
    tier: 'enterprise',
    health_status: 'saudavel',
    health_score: 70 + n,
    churn_risk: 'low',
    expansion_potential: 1000 * n,
    days_since_last_activity: n,
    total_revenue: 10000 * n,
    recommended_action: `Agir em ${n}`,
    ...over,
  };
}

function montar(accounts: AccountHealth[]) {
  useCustomerSuccess.mockReturnValue({
    data: {
      accounts,
      summary: {
        total_accounts: accounts.length,
        at_risk: 0,
        critical: 0,
        expansion_ready: 0,
        total_revenue_at_risk: 0,
        avg_health_score: 70,
      },
    },
    isLoading: false,
  });
  return render(
    <HelmetProvider>
      <CustomerSuccessHub />
    </HelmetProvider>
  );
}

describe('CustomerSuccessHub — acoes globais', () => {
  beforeEach(() => {
    exportToCSV.mockClear();
    gerarQbrMutate.mockClear();
    useCustomerSuccess.mockReset();
  });

  it('o botao de QBR dispara a geracao de verdade', async () => {
    // Antes nao tinha onClick nenhum: clicar nao fazia nada.
    montar([conta(1)]);

    await userEvent.click(
      screen.getByRole('button', { name: /gerar qbr automatizada/i })
    );

    expect(gerarQbrMutate).toHaveBeenCalledTimes(1);
    expect(gerarQbrMutate).toHaveBeenCalledWith({});
  });

  it('exporta as contas do filtro atual, com os campos de negocio', async () => {
    montar([conta(1), conta(2), conta(3)]);

    await userEvent.click(screen.getByRole('button', { name: /exportar carteira/i }));

    expect(exportToCSV).toHaveBeenCalledTimes(1);
    const linhas = exportToCSV.mock.calls[0]?.[0] as Record<string, unknown>[];
    expect(linhas).toHaveLength(3);
    expect(linhas[0]).toMatchObject({
      Conta: 'Conta 1',
      Tier: 'enterprise',
      'Risco de churn': 'low',
      'Dias sem atividade': 1,
      'Ação recomendada': 'Agir em 1',
    });
    expect(exportToCSV.mock.calls[0]?.[1]).toBe('carteira-customer-success');
  });

  it('a exportacao respeita a busca, levando so o que esta filtrado', async () => {
    montar([conta(1), conta(2, { account_name: 'Alvo' })]);

    await userEvent.type(screen.getByPlaceholderText(/buscar/i), 'Alvo');
    await userEvent.click(screen.getByRole('button', { name: /exportar carteira/i }));

    const linhas = exportToCSV.mock.calls[0]?.[0] as Record<string, unknown>[];
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({ Conta: 'Alvo' });
  });

  it('nao oferece exportacao quando nao ha conta no filtro', () => {
    montar([]);

    const botao = screen.getByRole('button', { name: /exportar carteira/i });
    expect(botao).toBeDisabled();
  });
});
