import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { BackendAutomationMonitor } from './BackendAutomationMonitor';

// A reatribuição é o quarto item da lista.
const executarReatribuicao = () =>
  screen.getAllByRole('button', { name: /Executar/ })[3] as HTMLElement;

async function abrirReatribuicao() {
  const user = userEvent.setup();
  // Mesmo staleTime do QueryClient do App: a prévia não pode herdá-lo.
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
  });
  render(
    <QueryClientProvider client={client}>
      <BackendAutomationMonitor />
    </QueryClientProvider>
  );
  await user.click(executarReatribuicao());
  return user;
}

describe('BackendAutomationMonitor — reatribuição automática', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('só conta antes de confirmar e mostra quantos clientes mudam', async () => {
    invoke.mockResolvedValueOnce({
      data: { dry_run: true, eligible: 7, reassigned: 0 },
      error: null,
    });
    invoke.mockResolvedValueOnce({ data: { reassigned: 7 }, error: null });
    const user = await abrirReatribuicao();

    expect(await screen.findByText(/7 cliente\(s\) inativo\(s\)/)).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('auto-reassign-inactive', {
      body: { dryRun: true },
    });

    await user.click(screen.getByRole('button', { name: 'Reatribuir' }));

    expect(await screen.findByText('7 cliente(s) reatribuído(s).')).toBeInTheDocument();
    expect(invoke).toHaveBeenLastCalledWith('auto-reassign-inactive', { body: {} });
  });

  it('cancelar não reatribui ninguém', async () => {
    invoke.mockResolvedValue({
      data: { dry_run: true, eligible: 2 },
      error: null,
    });
    const user = await abrirReatribuicao();
    await screen.findByText(/2 cliente\(s\)/);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('desligada nas configurações: avisa e não deixa confirmar', async () => {
    invoke.mockResolvedValue({ data: { enabled: false, reassigned: 0 }, error: null });
    await abrirReatribuicao();

    expect(await screen.findByText(/está desligada/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reatribuir' })).toBeDisabled();
  });

  it('nenhum cliente elegível: não deixa confirmar', async () => {
    invoke.mockResolvedValue({ data: { dry_run: true, eligible: 0 }, error: null });
    await abrirReatribuicao();

    expect(await screen.findByText(/Nenhum cliente está elegível/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reatribuir' })).toBeDisabled();
  });

  it('falha na contagem: informa, bloqueia a confirmação e permite tentar de novo', async () => {
    invoke.mockResolvedValueOnce({ data: null, error: new Error('403') });
    invoke.mockResolvedValueOnce({ data: { dry_run: true, eligible: 1 }, error: null });
    const user = await abrirReatribuicao();

    expect(await screen.findByText(/Nada foi alterado/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reatribuir' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText(/1 cliente\(s\)/)).toBeInTheDocument();
  });

  it('reabrir depois de executar conta de novo', async () => {
    invoke.mockResolvedValueOnce({ data: { dry_run: true, eligible: 7 }, error: null });
    invoke.mockResolvedValueOnce({ data: { reassigned: 7 }, error: null });
    invoke.mockResolvedValueOnce({ data: { dry_run: true, eligible: 0 }, error: null });
    const user = await abrirReatribuicao();
    await screen.findByText(/7 cliente\(s\) inativo\(s\)/);
    await user.click(screen.getByRole('button', { name: 'Reatribuir' }));
    await screen.findByText('7 cliente(s) reatribuído(s).');

    await user.click(executarReatribuicao());

    expect(await screen.findByText(/Nenhum cliente está elegível/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reatribuir' })).toBeDisabled();
    expect(invoke).toHaveBeenCalledTimes(3);
  });

  it('cancelar e reabrir mostra a contagem atual', async () => {
    invoke.mockResolvedValueOnce({ data: { dry_run: true, eligible: 2 }, error: null });
    invoke.mockResolvedValueOnce({ data: { dry_run: true, eligible: 5 }, error: null });
    const user = await abrirReatribuicao();
    await screen.findByText(/2 cliente\(s\)/);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );

    await user.click(executarReatribuicao());

    expect(await screen.findByText(/5 cliente\(s\)/)).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});
