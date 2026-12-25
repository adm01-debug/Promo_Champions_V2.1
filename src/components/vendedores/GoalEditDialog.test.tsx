import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setConfirmHandler } from '@/lib/navigationGuard';
import { GoalEditDialog } from './GoalEditDialog';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ upsert: () => Promise.resolve({ error: null }) }) },
}));

/**
 * Integração da guarda de descarte num diálogo real — não só do hook.
 * Antes, fechar este diálogo (clique fora, Esc ou X) jogava fora a meta e a
 * comissão que o gestor tinha digitado, sem perguntar nada.
 */
const VENDEDOR = {
  id: 'vend-1',
  name: 'Ana',
  commission_rate: 5,
  goalAmount: 10000,
};

function envolver(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function montar(onOpenChange = vi.fn()) {
  render(
    envolver(<GoalEditDialog open onOpenChange={onOpenChange} salesperson={VENDEDOR} />)
  );
  return onOpenChange;
}

afterEach(() => setConfirmHandler(null));

describe('GoalEditDialog — comissão', () => {
  it('não deixa digitar comissão aqui: ela vem do Departamento Pessoal', () => {
    montar();

    expect(screen.queryByLabelText(/comissão/i)).not.toBeInTheDocument();
    expect(screen.getByText(/definida no Departamento Pessoal/i)).toBeInTheDocument();
  });
});

describe('GoalEditDialog — guarda de descarte', () => {
  it('Esc fecha direto quando nada foi alterado', async () => {
    const perguntou = vi.fn(() => Promise.resolve(true));
    setConfirmHandler(perguntou);
    const onOpenChange = montar();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(perguntou).not.toHaveBeenCalled();
  });

  it('Esc pergunta antes de descartar depois de o gestor mudar a meta', async () => {
    const perguntou = vi.fn(() => Promise.resolve(false));
    setConfirmHandler(perguntou);
    const onOpenChange = montar();

    fireEvent.change(screen.getByLabelText(/meta mensal/i), {
      target: { value: '99999' },
    });

    fireEvent.keyDown(document.body, { key: 'Escape' });

    await waitFor(() => expect(perguntou).toHaveBeenCalled());
    // Gestor recusou: o diálogo NÃO fecha.
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('aceitar a confirmação fecha o diálogo', async () => {
    setConfirmHandler(() => Promise.resolve(true));
    const onOpenChange = montar();

    fireEvent.change(screen.getByLabelText(/meta mensal/i), {
      target: { value: '77777' },
    });

    fireEvent.keyDown(document.body, { key: 'Escape' });

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
