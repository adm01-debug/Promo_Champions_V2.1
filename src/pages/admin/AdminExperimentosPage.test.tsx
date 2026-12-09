import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  errors: {} as Record<string, { message: string } | null>,
  writes: [] as { table: string; op: string; payload?: unknown }[],
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u-1' } }) }));

vi.mock('@/integrations/supabase/client', () => {
  const make = (table: string) => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      eq: chain,
      order: chain,
      limit: chain,
      insert: (payload: unknown) => {
        db.writes.push({ table, op: 'insert', payload });
        const res = {
          data: { id: 'novo-1' },
          error: db.errors[`${table}:write`] ?? null,
        };
        return {
          select: () => ({ single: () => Promise.resolve(res) }),
          then: (r: (v: unknown) => unknown) => Promise.resolve(res).then(r),
        };
      },
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({
          data: db.tables[table] ?? [],
          error: db.errors[table] ?? null,
        }).then(resolve),
    });
    return q;
  };
  return { supabase: { from: (table: string) => make(table) } };
});

import AdminExperimentosPage from './AdminExperimentosPage';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminExperimentosPage />
    </QueryClientProvider>
  );
}

const experimento = {
  id: 'e1',
  name: 'Novo painel',
  description: 'Painel v2',
  is_active: true,
  start_date: null,
  end_date: null,
  created_at: '2026-12-01T00:00:00Z',
  experiment_variants: [
    { id: 'v1', experiment_id: 'e1', name: 'Controle', weight: 70, config: null },
    { id: 'v2', experiment_id: 'e1', name: 'Novo', weight: 30, config: null },
  ],
};

describe('AdminExperimentosPage', () => {
  beforeEach(() => {
    db.tables = { experiments: [], experiment_assignments: [], ab_tests: [] };
    db.errors = {};
    db.writes = [];
  });

  it('lista experimentos com variantes e pesos', async () => {
    db.tables.experiments = [experimento];
    renderPage();
    expect(await screen.findByText('Controle · peso 70')).toBeTruthy();
    expect(screen.getByText('Novo · peso 30')).toBeTruthy();
    expect(screen.getByText('Ativo')).toBeTruthy();
  });

  it('estado vazio', async () => {
    renderPage();
    expect(await screen.findByText(/Nenhum experimento criado/)).toBeTruthy();
    expect(await screen.findByText('Nenhum registro legado.')).toBeTruthy();
  });

  it('estado de erro com nova tentativa', async () => {
    db.errors.experiments = { message: 'boom' };
    renderPage();
    expect(
      await screen.findByText('Não foi possível carregar os experimentos.')
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
  });

  it('relatório compara distribuição real com os pesos', async () => {
    db.tables.experiments = [experimento];
    db.tables.experiment_assignments = [
      { variant_id: 'v1' },
      { variant_id: 'v1' },
      { variant_id: 'v2' },
      { variant_id: 'v2' },
    ];
    renderPage();
    const linha = (await screen.findByText('Controle', { selector: 'td' })).closest(
      'tr'
    ) as HTMLElement;
    expect(within(linha).getByText('70%')).toBeTruthy();
    expect(within(linha).getByText('50%')).toBeTruthy();
    expect(within(linha).getByText('-20 pp')).toBeTruthy();
  });

  it('mostra registros legados de ab_tests', async () => {
    db.tables.ab_tests = [{ id: 'ab-legado-1', created_at: '2026-01-05T00:00:00Z' }];
    renderPage();
    expect(await screen.findByText(/ab-legado-1/)).toBeTruthy();
  });

  it('cria experimento inativo e depois as variantes com pesos', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: /Novo experimento/ }));
    await user.type(await screen.findByLabelText('Nome'), 'Teste de CTA');
    await user.click(screen.getByRole('button', { name: 'Criar experimento' }));
    await waitFor(() => expect(db.writes).toHaveLength(2));
    expect(db.writes[0]).toMatchObject({
      table: 'experiments',
      payload: { name: 'Teste de CTA', is_active: false },
    });
    expect(db.writes[1]).toMatchObject({
      table: 'experiment_variants',
      payload: [
        { experiment_id: 'novo-1', name: 'Controle', weight: 50 },
        { experiment_id: 'novo-1', name: 'Variante B', weight: 50 },
      ],
    });
  });
});
