import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const single = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single }) }));
// usePlaybooks (consumido pelo PlaybooksManager) faz select('*').order(...)
const order = vi.fn(() => Promise.resolve({ data: [], error: null }));
const select = vi.fn(() => ({ order }));
const from = vi.fn(() => ({ insert, select }));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from } }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
// Painel de aderência depende de outras queries e não faz parte da criação.
vi.mock('./PlaybookAdherenceStats', () => ({ PlaybookAdherenceStats: () => null }));

const { PlaybookFormDialog } = await import('./PlaybookFormDialog');
const { PlaybooksManager } = await import('./PlaybooksManager');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  from.mockClear();
  insert.mockClear();
  single.mockReset().mockResolvedValue({ data: { id: 'pb-1' }, error: null });
});

describe('PlaybookFormDialog — criação de playbook', () => {
  it('salva o playbook com etapa e título e fecha o diálogo', async () => {
    const onOpenChange = vi.fn();
    render(<PlaybookFormDialog open onOpenChange={onOpenChange} defaultStage="lead" />, {
      wrapper,
    });

    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: '  Checklist de proposta  ' },
    });
    fireEvent.change(screen.getByLabelText('Etapa do funil'), {
      target: { value: 'proposal' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(insert).toHaveBeenCalled());
    expect(from).toHaveBeenCalledWith('playbooks');
    expect(insert).toHaveBeenCalledWith({
      stage: 'proposal',
      title: 'Checklist de proposta',
      description: undefined,
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('só oferece as 4 etapas agrupadas pelo manager', () => {
    render(<PlaybookFormDialog open onOpenChange={vi.fn()} defaultStage="lead" />, {
      wrapper,
    });

    const etapas = screen.getByLabelText('Etapa do funil') as HTMLSelectElement;
    expect([...etapas.options].map(o => o.value)).toEqual([
      'lead',
      'qualified',
      'proposal',
      'negotiation',
    ]);
  });

  it('sem título o Salvar fica desabilitado e nada é inserido', () => {
    render(<PlaybookFormDialog open onOpenChange={vi.fn()} defaultStage="lead" />, {
      wrapper,
    });

    const salvar = screen.getByRole('button', { name: 'Salvar' });
    expect(salvar).toBeDisabled();
    fireEvent.click(salvar);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe('PlaybooksManager — ponto de entrada da criação', () => {
  it('abre o diálogo na etapa da aba ativa pelo botão do cabeçalho', async () => {
    render(<PlaybooksManager />, { wrapper });

    fireEvent.click(await screen.findByRole('button', { name: 'Proposta: 0 playbooks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Criar Playbook' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Etapa do funil')).toHaveValue('proposal');
  });

  it('destrava o botão do empty state passando onCreate', async () => {
    render(<PlaybooksManager />, { wrapper });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Criar playbook para Lead' })
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Etapa do funil')).toHaveValue('lead');
  });
});
