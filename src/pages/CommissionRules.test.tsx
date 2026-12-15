import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import type { CommissionRule } from '@/hooks/useCommissionRules';
import CommissionRules from './CommissionRules';

/**
 * Etapa 146 -- o fluxo de regra de comissao que faltava testar.
 *
 * Por que importa: `commission_rules` define quanto cada vendedor recebe. A
 * precedencia e por `priority` (maior vence) e a regra sem vendedor vale para
 * todos; um upsert que perca o `id` na edicao cria uma regra duplicada, e uma
 * exclusao que atinja o registro errado muda o valor pago sem ninguem notar.
 */
const estado = vi.hoisted(() => ({
  rules: [] as CommissionRule[],
  upserts: [] as unknown[],
  deletes: [] as string[],
}));

vi.mock('@/hooks/useCommissionRules', () => ({
  useCommissionRules: () => ({ data: estado.rules, isLoading: false }),
  useUpsertCommissionRule: () => ({
    mutateAsync: (r: unknown) => {
      estado.upserts.push(r);
      return Promise.resolve({});
    },
    isPending: false,
  }),
  useDeleteCommissionRule: () => ({
    mutateAsync: (id: string) => {
      estado.deletes.push(id);
      return Promise.resolve();
    },
    isPending: false,
  }),
}));

vi.mock('@/hooks/useSalespeople', () => ({
  useSalespeople: () => ({ data: [{ id: 'sp1', name: 'Ana Vendedora' }] }),
}));

function rule(over: Partial<CommissionRule> = {}): CommissionRule {
  return {
    id: 'r1',
    name: 'Padrao',
    description: null,
    salesperson_id: null,
    category: null,
    percentage: 5,
    min_amount: null,
    max_amount: null,
    priority: 1,
    is_active: true,
    created_at: '2026-11-01T10:00:00.000Z',
    salespeople: null,
    ...over,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <CommissionRules />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('CommissionRules', () => {
  beforeEach(() => {
    estado.rules = [];
    estado.upserts.length = 0;
    estado.deletes.length = 0;
  });

  it('lista a regra com percentual e prioridade', () => {
    estado.rules = [rule({ name: 'Black Friday', percentage: 12, priority: 9 })];
    renderPage();

    expect(screen.getByText('Black Friday')).toBeInTheDocument();
    expect(screen.getByText('12%')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
  });

  it('cria regra nova com o percentual digitado, sem vendedor (vale para todos)', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /nova regra/i }));
    fireEvent.change(screen.getByPlaceholderText(/black friday/i), {
      target: { value: 'Retencao' },
    });
    fireEvent.change(screen.getByPlaceholderText('10'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar regra/i }));

    await waitFor(() => expect(estado.upserts).toHaveLength(1));
    const enviado = estado.upserts[0] as Record<string, unknown>;
    expect(enviado.name).toBe('Retencao');
    expect(enviado.percentage).toBe(8);
    expect(enviado.salesperson_id).toBeUndefined();
    expect(enviado.id).toBeUndefined();
  });

  it('editar mantem o id -- nao cria regra duplicada', async () => {
    estado.rules = [rule({ id: 'r1', name: 'Padrao', percentage: 5 })];
    renderPage();

    fireEvent.click(screen.getAllByRole('button')[1]!);
    const nome = screen.getByDisplayValue('Padrao');
    fireEvent.change(nome, { target: { value: 'Padrao revisado' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar regra/i }));

    await waitFor(() => expect(estado.upserts).toHaveLength(1));
    const enviado = estado.upserts[0] as Record<string, unknown>;
    expect(enviado.id).toBe('r1');
    expect(enviado.name).toBe('Padrao revisado');
    expect(enviado.salesperson_id).toBeNull();
  });

  it('excluir pede confirmacao e apaga exatamente a regra escolhida', async () => {
    estado.rules = [rule({ id: 'r1', name: 'A' }), rule({ id: 'r2', name: 'B' })];
    renderPage();

    const linhaA = screen.getByText('A').closest('tr')!;
    // ultimo botao da linha = lixeira (o primeiro e o switch de ativo)
    const botoes = linhaA.querySelectorAll('button');
    fireEvent.click(botoes[botoes.length - 1]!);
    await screen.findByRole('alertdialog');
    expect(estado.deletes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /^excluir$/i }));
    await waitFor(() => expect(estado.deletes).toEqual(['r1']));
  });
});
