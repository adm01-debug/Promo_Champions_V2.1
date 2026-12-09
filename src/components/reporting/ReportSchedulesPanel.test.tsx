import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
  insercoes: [] as Array<{ tabela: string; valor: unknown }>,
  invoke: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/csvExporter', () => ({ exportToCSV: vi.fn(() => Promise.resolve()) }));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
      functions: { invoke: (...a: unknown[]) => estado.invoke(...a) },
      from: (t: string) => ({
        ...criarClienteMock(estado.respostas).from(t),
        insert: (valor: unknown) => {
          estado.insercoes.push({ tabela: t, valor });
          return Promise.resolve({ error: null });
        },
        update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      }),
    },
  };
});

import { ReportSchedulesPanel } from './ReportSchedulesPanel';

const renderPanel = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReportSchedulesPanel />
    </QueryClientProvider>
  );

const agendamento = {
  id: 'a1',
  report_id: 'r1',
  frequency: 'weekly',
  day_of_week: 1,
  day_of_month: null,
  time_of_day: '08:00:00',
  recipients: ['ana@empresa.com'],
  format: 'csv',
  is_active: true,
  last_run_at: null,
  next_run_at: '2026-12-14T11:00:00Z',
  created_at: '2026-12-01T00:00:00Z',
};

describe('ReportSchedulesPanel', () => {
  beforeEach(() => {
    estado.respostas = {};
    estado.insercoes = [];
    estado.invoke.mockReset();
  });

  it('vazio nos dois blocos', async () => {
    renderPanel();
    expect(await screen.findByText('Nenhum agendamento criado.')).toBeInTheDocument();
    expect(
      await screen.findByText('Nenhuma execução registrada ainda.')
    ).toBeInTheDocument();
  });

  it('erro de leitura dos agendamentos aparece', async () => {
    estado.respostas.report_schedules = { data: null, error: { message: 'boom' } };
    renderPanel();
    expect(
      await screen.findByText(/Não foi possível carregar os agendamentos/)
    ).toBeInTheDocument();
  });

  it('lista agendamento e histórico', async () => {
    estado.respostas.custom_reports = {
      data: [
        {
          id: 'r1',
          name: 'Vendas da semana',
          entity: 'sales',
          config: {},
          is_shared: false,
        },
      ],
      error: null,
    };
    estado.respostas.report_schedules = { data: [agendamento], error: null };
    estado.respostas.report_executions = {
      data: [
        {
          id: 'e1',
          schedule_id: 'a1',
          report_id: 'r1',
          executed_at: '2026-12-08T10:00:00Z',
          status: 'failed',
          rows_count: null,
          duration_ms: 1500,
          error_message: 'timeout',
          recipients_sent: [],
        },
      ],
      error: null,
    };
    renderPanel();
    expect(await screen.findByText('Toda segunda às 08:00')).toBeInTheDocument();
    expect(screen.getByText('ana@empresa.com')).toBeInTheDocument();
    expect(await screen.findByText('Falhou')).toBeInTheDocument();
    expect(screen.getByText('timeout')).toBeInTheDocument();
  });

  it('executar agora roda o relatório e registra a execução', async () => {
    estado.respostas.custom_reports = {
      data: [{ id: 'r1', name: 'Vendas', entity: 'sales', config: {}, is_shared: false }],
      error: null,
    };
    estado.respostas.report_schedules = { data: [agendamento], error: null };
    estado.invoke.mockResolvedValue({
      data: { ok: true, rows: [{ a: 1 }, { a: 2 }] },
      error: null,
    });
    renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: /Executar agora/ }));
    await waitFor(() =>
      expect(estado.insercoes.find(i => i.tabela === 'report_executions')).toBeDefined()
    );
    expect(
      estado.insercoes.find(i => i.tabela === 'report_executions')?.valor
    ).toMatchObject({
      schedule_id: 'a1',
      report_id: 'r1',
      status: 'success',
      rows_count: 2,
    });
    expect(estado.invoke).toHaveBeenCalledWith(
      'report-builder-execute',
      expect.objectContaining({ body: expect.objectContaining({ report_id: 'r1' }) })
    );
  });

  it('falha na execução é registrada como failed', async () => {
    estado.respostas.report_schedules = { data: [agendamento], error: null };
    estado.invoke.mockResolvedValue({ data: null, error: new Error('edge fora do ar') });
    renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: /Executar agora/ }));
    await waitFor(() =>
      expect(
        estado.insercoes.find(i => i.tabela === 'report_executions')?.valor
      ).toMatchObject({
        status: 'failed',
        error_message: 'edge fora do ar',
      })
    );
  });
});
