import { render, screen, waitFor } from '@testing-library/react';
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

vi.mock('@/integrations/supabase/client', () => {
  const make = (table: string) => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      eq: chain,
      is: chain,
      order: chain,
      limit: chain,
      insert: (payload: unknown) => {
        db.writes.push({ table, op: 'insert', payload });
        return Promise.resolve({
          data: null,
          error: db.errors[`${table}:write`] ?? null,
        });
      },
      update: (payload: unknown) => {
        db.writes.push({ table, op: 'update', payload });
        return { eq: () => Promise.resolve({ data: null, error: null }) };
      },
      delete: () => {
        db.writes.push({ table, op: 'delete' });
        return { eq: () => Promise.resolve({ data: null, error: null }) };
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

import AdminRegrasDePrecoPage from './AdminRegrasDePrecoPage';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminRegrasDePrecoPage />
    </QueryClientProvider>
  );
}

const regra = {
  id: 'r1',
  name: 'Volume 500+',
  rule_type: 'quantity_tier',
  product_id: null,
  min_quantity: 500,
  discount_percentage: 8,
  active: true,
  created_at: '2026-12-01T00:00:00Z',
  products: null,
};

describe('AdminRegrasDePrecoPage', () => {
  beforeEach(() => {
    db.tables = { products: [], pricing_rules: [], price_protection_rules: [] };
    db.errors = {};
    db.writes = [];
  });

  it('lista as regras de escalonamento vindas do banco', async () => {
    db.tables.pricing_rules = [regra];
    renderPage();
    expect(await screen.findByText('Volume 500+')).toBeTruthy();
    expect(screen.getByText('Todos os produtos')).toBeTruthy();
    expect(screen.getByText('500 un.')).toBeTruthy();
    expect(screen.getByText('8%')).toBeTruthy();
  });

  it('mostra estado vazio quando não há regras', async () => {
    renderPage();
    expect(
      await screen.findByText(/Nenhuma regra de escalonamento cadastrada/)
    ).toBeTruthy();
  });

  it('mostra erro com nova tentativa quando a leitura falha', async () => {
    db.errors.pricing_rules = { message: 'boom' };
    renderPage();
    expect(await screen.findByText('Não foi possível carregar as regras.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
  });

  it('cria regra de escalonamento com o tipo quantity_tier', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: /Nova regra/ }));
    await user.type(await screen.findByLabelText('Nome'), 'Volume 100+');
    await user.type(screen.getByLabelText('Quantidade mínima'), '100');
    await user.type(screen.getByLabelText('Desconto (%)'), '5');
    await user.click(screen.getByRole('button', { name: 'Salvar regra' }));
    await waitFor(() => expect(db.writes).toHaveLength(1));
    expect(db.writes[0]).toMatchObject({
      table: 'pricing_rules',
      op: 'insert',
      payload: {
        name: 'Volume 100+',
        rule_type: 'quantity_tier',
        product_id: null,
        min_quantity: 100,
        discount_percentage: 5,
        active: true,
      },
    });
  });

  it('não deixa salvar desconto acima de 100%', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: /Nova regra/ }));
    await user.type(await screen.findByLabelText('Nome'), 'X');
    await user.type(screen.getByLabelText('Quantidade mínima'), '10');
    await user.type(screen.getByLabelText('Desconto (%)'), '150');
    expect(
      (screen.getByRole('button', { name: 'Salvar regra' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('lista proteções de margem e mostra o corte automático', async () => {
    db.tables.price_protection_rules = [
      {
        id: 'p1',
        product_id: null,
        min_margin_pct: 25,
        auto_apply: true,
        is_active: true,
        created_at: '2026-12-01T00:00:00Z',
        products: null,
      },
    ];
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Margem mínima' }));
    expect(await screen.findByText('25%')).toBeTruthy();
    expect(screen.getByText('Sim')).toBeTruthy();
  });

  it('estado vazio da margem mínima', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Margem mínima' }));
    expect(await screen.findByText(/Nenhuma proteção de margem cadastrada/)).toBeTruthy();
  });
});
