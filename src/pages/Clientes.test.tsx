import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/clients/CreateClientDialog', () => ({
  CreateClientDialog: () => <div data-testid="create-client-dialog" />,
}));
vi.mock('@/components/clients/EditClientDialog', () => ({
  EditClientDialog: () => null,
}));
vi.mock('@/components/clients/ClientTimeline', () => ({
  ClientTimeline: () => null,
}));
vi.mock('@/components/clients/Client360View', () => ({
  Client360View: () => null,
}));
vi.mock('@/components/email/AIEmailComposerButton', () => ({
  AIEmailComposerButton: () => null,
}));

const refetch = vi.fn();
const estadoDaConsulta = { isError: true };

vi.mock('@/hooks/crm/useClients', () => ({
  useClientsPage: () => ({
    data: estadoDaConsulta.isError ? undefined : { rows: [], total: 0 },
    isLoading: false,
    isError: estadoDaConsulta.isError,
    refetch,
  }),
  useClientByName: () => ({ data: null }),
  useDeleteClient: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/hooks/useICPData', () => ({
  useICPDataMap: () => ({ icpMap: {} }),
}));
vi.mock('@/hooks/crm/useClientPredictions', () => ({
  useClientPredictions: () => ({ data: undefined }),
}));

const { default: Clientes } = await import('./Clientes');

function renderizar() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Clientes />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Clientes', () => {
  it('mostra estado de erro com nova tentativa, nao "Nenhum cliente", quando a consulta falha', () => {
    estadoDaConsulta.isError = true;
    renderizar();

    expect(screen.getByText('Não foi possível carregar os clientes')).toBeTruthy();
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeTruthy();
    expect(screen.queryByText('Nenhum cliente')).toBeNull();
  });

  it('mantem "Nenhum cliente" quando a consulta deu certo e veio vazia', () => {
    estadoDaConsulta.isError = false;
    renderizar();

    expect(screen.getByText('Nenhum cliente')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar os clientes')).toBeNull();
  });
});
