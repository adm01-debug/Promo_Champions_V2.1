import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

const toast = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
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

  it('nao oferece varredura: a execucao esta desligada', () => {
    renderPanel();

    expect(screen.queryByRole('button', { name: 'Ver o que seria alterado' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Anonimizar campos livres' })
    ).toBeInTheDocument();
  });

  it('avisa que o pedido segue registrado e em aberto, sem chamar o banco', () => {
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Anonimizar campos livres' }));

    expect(toast.info).toHaveBeenCalledWith(
      'Esta execução está desligada. O pedido continua registrado e em aberto, com data e responsável.'
    );
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
