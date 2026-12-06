import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AgendaEvent } from '@/hooks/calendar/useAgendaEvents';

const estadoDaAgenda: { isError: boolean; data: AgendaEvent[] } = {
  isError: true,
  data: [],
};
const recarregar = vi.fn();

vi.mock('@/hooks/calendar/useAgendaEvents', () => ({
  useAgendaEvents: () => ({
    data: estadoDaAgenda.data,
    isLoading: false,
    isError: estadoDaAgenda.isError,
    refetch: recarregar,
  }),
  useCreateAgendaEvent: () => ({ mutate: vi.fn(), isPending: false }),
  useCompleteAgendaEvent: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteAgendaEvent: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/crm/useClients', () => ({
  useClients: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/hooks/sales/useSalesData', () => ({
  useSalesData: () => ({ data: [], isLoading: false }),
}));

const { default: Agenda } = await import('./Agenda');

function renderAgenda() {
  return render(
    <HelmetProvider>
      <Agenda />
    </HelmetProvider>
  );
}

describe('Agenda', () => {
  beforeEach(() => {
    estadoDaAgenda.isError = true;
    estadoDaAgenda.data = [];
    recarregar.mockClear();
  });

  it('falha de leitura nao aparece como agenda vazia', () => {
    renderAgenda();
    expect(screen.getByText('Não foi possível carregar a agenda')).toBeInTheDocument();
    expect(screen.queryByText('Nenhum evento')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('agenda realmente vazia continua mostrando "Nenhum evento"', () => {
    estadoDaAgenda.isError = false;
    renderAgenda();
    expect(screen.getAllByText('Nenhum evento').length).toBeGreaterThan(0);
    expect(
      screen.queryByText('Não foi possível carregar a agenda')
    ).not.toBeInTheDocument();
  });
});
