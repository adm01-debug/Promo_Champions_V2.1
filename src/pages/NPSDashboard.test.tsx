import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const estado = { isError: false };

const pesquisaRespondida = {
  id: 's1',
  client_name: 'Cliente A',
  status: 'responded',
  score: 10,
  comment: null,
  created_at: '2026-12-01T10:00:00Z',
};

vi.mock('@/hooks/useNPSSurveys', () => ({
  useNPSSurveys: () => ({
    data: estado.isError ? undefined : [pesquisaRespondida],
    isLoading: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
  useNPSStats: () =>
    estado.isError
      ? null
      : { nps: 100, promoters: 1, passives: 0, detractors: 0, total: 1, avgScore: 10 },
  useCreateNPSSurvey: () => ({ mutate: vi.fn(), isPending: false }),
  useRespondNPSSurvey: () => ({ mutate: vi.fn(), isPending: false }),
}));

async function renderPage() {
  const { default: NPSDashboard } = await import('./NPSDashboard');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <NPSDashboard />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('NPSDashboard', () => {
  beforeEach(() => {
    estado.isError = false;
  });

  it('falha de leitura mostra aviso em vez de painel vazio', async () => {
    estado.isError = true;
    await renderPage();

    expect(screen.getByText(/Não foi possível carregar o NPS/i)).toBeTruthy();
    expect(screen.getByText(/a lista de pesquisas não pôde ser carregada/i)).toBeTruthy();
  });

  it('leitura com sucesso mostra os cartoes do nps', async () => {
    await renderPage();

    expect(screen.queryByText(/Não foi possível carregar o NPS/i)).toBeNull();
    expect(screen.getByText(/Promotores/i)).toBeTruthy();
  });
});
