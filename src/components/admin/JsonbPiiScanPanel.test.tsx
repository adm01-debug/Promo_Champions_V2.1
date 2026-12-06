import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

const toast = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

vi.mock('sonner', () => ({ toast }));

const { JsonbPiiScanPanel } = await import('./JsonbPiiScanPanel');

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

function renderPanel() {
  return render(
    <Wrapper>
      <JsonbPiiScanPanel />
    </Wrapper>
  );
}

function preencherEmail(valor = 'pessoa@exemplo.com') {
  fireEvent.change(screen.getByLabelText('E-mail do titular'), {
    target: { value: valor },
  });
}

const PREVIA = {
  dry_run: true,
  linhas_afetadas: 3,
  por_tabela: { webhook_events: 2, audit_log: 1 },
  erros: {},
  chaves_varridas: ['email', 'phone'],
};

describe('JsonbPiiScanPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('só libera a varredura depois de um identificador', () => {
    renderPanel();

    const botao = screen.getByRole('button', { name: 'Ver o que seria alterado' });
    expect(botao).toBeDisabled();
    expect(
      screen.getByText('Preencha um identificador para liberar a varredura.')
    ).toBeInTheDocument();

    preencherEmail();
    expect(botao).toBeEnabled();
  });

  it('a prévia mostra por tabela e deixa claro que nada foi alterado', async () => {
    mocks.rpc.mockResolvedValue({ data: PREVIA, error: null });
    renderPanel();
    preencherEmail();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));

    expect(await screen.findByText('Prévia — nada foi alterado')).toBeInTheDocument();
    expect(screen.getByText('webhook_events')).toBeInTheDocument();
    expect(screen.getByText('3 registro(s) em 2 tabela(s)')).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledWith(
      'anonymize_jsonb_pii',
      expect.objectContaining({ p_dry_run: true })
    );
  });

  it('não oferece aplicar sem prévia, e só aplica após confirmar', async () => {
    mocks.rpc.mockResolvedValue({ data: PREVIA, error: null });
    renderPanel();
    preencherEmail();

    expect(screen.queryByRole('button', { name: /Anonimizar 3/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));
    const aplicar = await screen.findByRole('button', {
      name: 'Anonimizar 3 registro(s)',
    });

    mocks.rpc.mockResolvedValue({
      data: { ...PREVIA, dry_run: false, linhas_afetadas: 3 },
      error: null,
    });
    fireEvent.click(aplicar);

    expect(await screen.findByText('Anonimizar campos livres?')).toBeInTheDocument();
    // Enquanto o diálogo está aberto, nada foi aplicado ainda.
    expect(mocks.rpc).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Anonimizar agora' }));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenLastCalledWith(
        'anonymize_jsonb_pii',
        expect.objectContaining({ p_dry_run: false })
      )
    );
    expect(await screen.findByText('Aplicado')).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith(
      '3 registro(s) anonimizado(s) em campos livres.'
    );
  });

  it('mostra as tabelas que a varredura não conseguiu ler', async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        ...PREVIA,
        erros: { tabela_sem_pk: 'sem primary key de coluna unica' },
      },
      error: null,
    });
    renderPanel();
    preencherEmail();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));

    expect(
      await screen.findByText('1 tabela(s) não puderam ser varridas:')
    ).toBeInTheDocument();
    expect(screen.getByText(/sem primary key de coluna unica/)).toBeInTheDocument();
  });

  it('avisa quem não é admin em vez de mostrar erro cru do banco', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: 'forbidden: somente admin/manager ou service_role' },
    });
    renderPanel();
    preencherEmail();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Só admin ou gestor pode varrer PII em campos livres.'
      )
    );
    expect(screen.queryByText(/Prévia/)).toBeNull();
  });

  it('avisa quando o titular não tem dado em campo livre', async () => {
    mocks.rpc.mockResolvedValue({
      data: { ...PREVIA, linhas_afetadas: 0, por_tabela: {} },
      error: null,
    });
    renderPanel();
    preencherEmail();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));

    expect(
      await screen.findByText('Nenhum campo livre com dado desse titular.')
    ).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith(
      'Nenhum dado do titular encontrado em campos livres.'
    );
    expect(screen.queryByRole('button', { name: /^Anonimizar \d/ })).toBeNull();
  });

  it('descarta o resultado quando o identificador muda, para não aplicar prévia velha', async () => {
    mocks.rpc.mockResolvedValue({ data: PREVIA, error: null });
    renderPanel();
    preencherEmail();

    fireEvent.click(screen.getByRole('button', { name: 'Ver o que seria alterado' }));
    expect(await screen.findByText('Prévia — nada foi alterado')).toBeInTheDocument();

    preencherEmail('outro@exemplo.com');

    await waitFor(() =>
      expect(screen.queryByText('Prévia — nada foi alterado')).toBeNull()
    );
    expect(screen.queryByRole('button', { name: /^Anonimizar \d/ })).toBeNull();
  });
});
