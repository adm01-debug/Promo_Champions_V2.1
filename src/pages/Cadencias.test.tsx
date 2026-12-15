import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const estado = { isError: false, isErrorStats: false, isErrorProspects: false };

vi.mock('@/hooks/useCadences', () => ({
  useCadences: () => ({
    data: estado.isError ? undefined : [],
    isLoading: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
  useCadenceStats: () => ({
    data: estado.isErrorStats ? undefined : { prospectsInCadence: 7 },
    isError: estado.isErrorStats,
  }),
  useArchiveCadence: () => ({ mutateAsync: vi.fn(), mutate: vi.fn(), isPending: false }),
  useRestoreCadence: () => ({ mutateAsync: vi.fn(), mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/cadences/useCadenceQueries', () => ({
  useProspectCadences: () => ({
    data: estado.isErrorProspects ? undefined : [],
    isError: estado.isErrorProspects,
  }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: vi.fn().mockResolvedValue({ data: null }) } },
}));

vi.mock('@/components/cadences/CreateCadenceDialog', () => ({
  CreateCadenceDialog: () => null,
}));
vi.mock('@/components/cadences/EnrollmentRulesDialog', () => ({
  EnrollmentRulesDialog: () => null,
}));
vi.mock('@/components/cadences/ABTestDialog', () => ({ ABTestDialog: () => null }));
vi.mock('@/components/cadences/CadenceCard', () => ({ CadenceCard: () => null }));
vi.mock('@/components/cadences/ContactRulesDialog', () => ({
  ContactRulesDialog: () => null,
}));
vi.mock('@/components/cadences/TodaysCadenceTasks', () => ({
  TodaysCadenceTasks: () => null,
}));
vi.mock('@/components/cadences/CadenceMetricsPanel', () => ({
  CadenceMetricsPanel: () => null,
}));
vi.mock('@/components/cadences/ProspectCadenceControls', () => ({
  ProspectCadenceControls: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceTemplateManager', () => ({
  CadenceTemplateManager: () => null,
}));
vi.mock('@/components/sales/cadence/ContactFrequencyRules', () => ({
  ContactFrequencyRules: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceSimulationDialog', () => ({
  CadenceSimulationDialog: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceFunnel', () => ({
  CadenceFunnel: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceReportPanel', () => ({
  CadenceReportPanel: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceFunnelConfig', () => ({
  CadenceFunnelConfig: () => null,
}));
vi.mock('@/components/sales/cadence/LeadDetailedAuditLogs', () => ({
  LeadDetailedAuditLogs: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceAlertConfig', () => ({
  CadenceAlertConfig: () => null,
}));
vi.mock('@/components/sales/cadence/CadenceOutcomeConfig', () => ({
  CadenceOutcomeConfig: () => null,
}));
vi.mock('@/components/sales/cadence/RuleAuditLogs', () => ({
  RuleAuditLogs: () => null,
}));
vi.mock('@/components/sales/cadence/EliteCadenceAnalytics', () => ({
  EliteCadenceAnalytics: () => null,
}));

async function renderPage() {
  const { default: Cadencias } = await import('./Cadencias');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Cadencias />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Cadencias', () => {
  beforeEach(() => {
    estado.isError = false;
    estado.isErrorStats = false;
    estado.isErrorProspects = false;
  });

  it('falha de leitura nao vira "nenhuma cadencia encontrada"', async () => {
    estado.isError = true;
    await renderPage();

    expect(screen.getByText(/Não foi possível carregar as cadências/i)).toBeTruthy();
    expect(screen.queryByText(/Nenhuma cadência/i)).toBeNull();
  });

  it('sem cadencia de verdade mantem o estado vazio', async () => {
    await renderPage();

    expect(screen.getByText(/Nenhuma cadência criada/i)).toBeTruthy();
    expect(screen.queryByText(/Não foi possível carregar as cadências/i)).toBeNull();
  });

  it('falha nas estatisticas mostra tracinho em vez de zero', async () => {
    estado.isErrorStats = true;
    const { container } = await renderPage();

    expect(container.textContent).toContain('—');
  });

  it('falha nos leads em cadencia nao vira lista vazia', async () => {
    estado.isErrorProspects = true;
    await renderPage();
    await userEvent.click(screen.getByRole('tab', { name: /Auditoria por Lead/i }));

    expect(
      screen.getByText(/Não foi possível carregar os leads em cadência/i)
    ).toBeTruthy();
    expect(screen.queryByText(/Nenhum lead em cadência encontrado/i)).toBeNull();
  });
});
