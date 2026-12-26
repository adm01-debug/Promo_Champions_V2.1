import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  linhas: {} as Record<string, unknown[]>,
  insert: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const q: Record<string, unknown> = {};
      for (const metodo of ['select', 'eq', 'in', 'order']) q[metodo] = () => q;
      q.insert = (linha: unknown) => {
        estado.insert(tabela, linha);
        return Promise.resolve({ error: null });
      };
      q.then = (ok: (v: unknown) => unknown) =>
        Promise.resolve({ data: estado.linhas[tabela] ?? [], error: null }).then(ok);
      return q;
    },
  },
}));

vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => ({ isAdmin: true }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Radix Select não abre no jsdom: um <select> nativo mantém o contrato.
vi.mock('@/components/ui/select', () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value: string;
    onValueChange: (v: string) => void;
    children: ReactNode;
  }) => (
    <select value={value} onChange={e => onValueChange(e.target.value)}>
      <option value="">-</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));

import { FollowUpTerritoryRules } from './FollowUpTerritoryRules';

function renderizar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FollowUpTerritoryRules />
    </QueryClientProvider>
  );
}

const botao = () => screen.getByRole('button', { name: /adicionar regra/i });
// Ordem na tela: território, vendedor, template.
const selects = () =>
  screen.getAllByRole('combobox') as [HTMLElement, HTMLElement, HTMLElement];

describe('FollowUpTerritoryRules', () => {
  beforeEach(() => {
    estado.insert.mockClear();
    estado.linhas = {
      territories: [{ id: 't1', name: 'Sudeste' }],
      follow_up_templates: [{ id: 'tpl-1', name: 'reativacao' }],
      salespeople: [{ auth_user_id: 'u1', name: 'Ana' }],
      follow_up_territory_rules: [],
    };
  });

  it('grava o território cadastrado com vendedor "Todos", exigindo template', async () => {
    renderizar();
    await screen.findByRole('option', { name: 'Sudeste' });
    await screen.findByRole('option', { name: 'reativacao' });
    const [territorio, vendedor, template] = selects();

    fireEvent.change(territorio, { target: { value: 'Sudeste' } });
    fireEvent.change(vendedor, { target: { value: 'none' } });
    expect(botao()).toBeDisabled();
    fireEvent.change(template, { target: { value: 'tpl-1' } });
    fireEvent.click(botao());

    await waitFor(() =>
      expect(estado.insert).toHaveBeenCalledWith('follow_up_territory_rules', {
        territory: 'Sudeste',
        salesperson_id: null,
        whatsapp_template_id: 'tpl-1',
      })
    );
  });

  it('não deixa criar regra sem vendedor nem território', async () => {
    renderizar();
    await screen.findByRole('option', { name: 'reativacao' });
    const [, , template] = selects();
    fireEvent.change(template, { target: { value: 'tpl-1' } });
    expect(botao()).toBeDisabled();
  });

  it('marca como sem efeito a regra de um território que não existe', async () => {
    estado.linhas.follow_up_territory_rules = [
      { id: 'r1', territory: 'Marte', whatsapp_template_id: 'tpl-1' },
      { id: 'r2', territory: 'sudeste', whatsapp_template_id: 'tpl-1' },
    ];
    renderizar();
    expect(
      await screen.findByText('Sem efeito: território não cadastrado')
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^Sem efeito/)).toHaveLength(1);
  });

  it('avisa quando não há template cadastrado', async () => {
    estado.linhas.follow_up_templates = [];
    renderizar();
    expect(
      await screen.findByText('Nenhum template ativo cadastrado.')
    ).toBeInTheDocument();
  });
});
