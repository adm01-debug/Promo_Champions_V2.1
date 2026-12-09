import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resp = { data: unknown; error: { message: string } | null };
const tabelas = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
  gravacoes: [] as Array<{ tabela: string; op: string; payload: unknown }>,
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => {
  const make = (tabela: string) => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    const resp = (): Resp => tabelas.respostas[tabela] ?? { data: [], error: null };
    const gravar = (op: string) => (payload: unknown) => {
      tabelas.gravacoes.push({ tabela, op, payload });
      return q;
    };
    Object.assign(q, {
      select: chain,
      eq: chain,
      order: chain,
      insert: gravar('insert'),
      update: gravar('update'),
      delete: gravar('delete'),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(resp()).then(ok),
    });
    return q;
  };
  return { supabase: { from: make } };
});

import AdminCoachingConfigPage from './AdminCoachingConfigPage';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminCoachingConfigPage />
    </QueryClientProvider>
  );
}

describe('AdminCoachingConfigPage', () => {
  beforeEach(() => {
    tabelas.respostas = {};
    tabelas.gravacoes = [];
  });

  it('mostra os pesos configurados e libera salvar quando somam 100', async () => {
    tabelas.respostas.coaching_scorecard_config = {
      data: [
        {
          id: '1',
          dimension_name: 'talk',
          weight: 60,
          description: null,
          is_active: true,
        },
        {
          id: '2',
          dimension_name: 'questions',
          weight: 40,
          description: null,
          is_active: true,
        },
      ],
      error: null,
    };
    renderPage();
    expect(await screen.findByText('Soma: 100')).toBeInTheDocument();
    const salvar = screen.getByRole('button', { name: 'Salvar pesos' });
    expect(salvar).toBeEnabled();
    await userEvent.click(salvar);
    await waitFor(() =>
      expect(tabelas.gravacoes.filter(g => g.op === 'update')).toHaveLength(2)
    );
  });

  it('bloqueia salvar quando a soma não fecha 100', async () => {
    tabelas.respostas.coaching_scorecard_config = {
      data: [
        {
          id: '1',
          dimension_name: 'talk',
          weight: 70,
          description: null,
          is_active: true,
        },
      ],
      error: null,
    };
    renderPage();
    expect(await screen.findByText('Soma: 70')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar pesos' })).toBeDisabled();
    expect(screen.getByText(/precisam somar 100/)).toBeInTheDocument();
  });

  it('estado vazio dos pesos explica o que fazer', async () => {
    renderPage();
    expect(await screen.findByText(/Nenhum peso configurado ainda/)).toBeInTheDocument();
  });

  it('erro de leitura dos pesos aparece, não vira vazio', async () => {
    tabelas.respostas.coaching_scorecard_config = {
      data: null,
      error: { message: 'permission denied' },
    };
    renderPage();
    expect(
      await screen.findByText(/Não foi possível carregar os pesos/)
    ).toBeInTheDocument();
  });

  it('lista benchmarks e gatilhos nas outras abas, com vazio e erro', async () => {
    tabelas.respostas.call_metric_benchmarks = {
      data: [
        {
          id: 'b1',
          metric: 'pace_score',
          p25: 30,
          p50: 50,
          p75: 70,
          target_min: 45,
          target_max: 65,
        },
      ],
      error: null,
    };
    tabelas.respostas.call_intelligence_triggers = {
      data: null,
      error: { message: 'boom' },
    };
    renderPage();
    await userEvent.click(screen.getByRole('tab', { name: 'Benchmarks' }));
    expect(await screen.findByText('Nota de ritmo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Gatilhos' }));
    expect(
      await screen.findByText(/Não foi possível carregar os gatilhos/)
    ).toBeInTheDocument();
  });

  it('gatilhos vazios mostram o estado vazio', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('tab', { name: 'Gatilhos' }));
    expect(await screen.findByText('Nenhum gatilho cadastrado.')).toBeInTheDocument();
  });
});
