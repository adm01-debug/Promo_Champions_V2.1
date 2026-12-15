import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const removeChannel = vi.fn();
const loadRows = vi.fn(async (): Promise<{ data: unknown; error: unknown }> => ({
  data: [],
  error: null,
}));
const getSession = vi.fn(async (): Promise<{ data: { session: unknown } }> => ({
  data: { session: null },
}));

vi.mock('@/integrations/supabase/client', () => {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
  };
  return {
    supabase: {
      channel: () => channel,
      removeChannel: (...args: unknown[]) => removeChannel(...args),
      auth: { getSession: () => getSession() },
      from: () => {
        const builder = {
          select: () => builder,
          eq: () => loadRows(),
        };
        return builder;
      },
    },
  };
});

import RaceSpectator from './RaceSpectator';

const SEASON = '4f1d2c3b-5a69-4e8f-9a0b-1c2d3e4f5a6b';

function renderSpectator(seasonId = SEASON) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/corrida/espectador/${seasonId}`]}>
        <Routes>
          <Route path="/corrida/espectador/:seasonId" element={<RaceSpectator />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('RaceSpectator — canais de tempo real liberados (etapa 138)', () => {
  it('remove o canal ao desmontar a tela', () => {
    removeChannel.mockClear();
    const { unmount } = renderSpectator();

    expect(removeChannel).not.toHaveBeenCalled();
    unmount();
    expect(removeChannel).toHaveBeenCalledTimes(1);
  });
});

describe('RaceSpectator — diz o que esta acontecendo (etapa 114)', () => {
  beforeEach(() => {
    loadRows.mockReset();
    getSession.mockReset();
  });

  it('sem sessao, pista vazia NAO afirma que nao ha piloto', async () => {
    loadRows.mockResolvedValue({ data: [], error: null });
    getSession.mockResolvedValue({ data: { session: null } });
    renderSpectator();

    expect(await screen.findByText(/não é exibida sem sessão iniciada/i)).toBeDefined();
    expect(screen.queryByText(/^Nenhum piloto na pista\.$/)).toBeNull();
    expect(screen.getByRole('link', { name: /entrar para acompanhar/i })).toBeDefined();
  });

  it('com sessao e temporada sem piloto, ai sim diz que nao ha piloto', async () => {
    loadRows.mockResolvedValue({ data: [], error: null });
    getSession.mockResolvedValue({ data: { session: { access_token: 'x' } } });
    renderSpectator();

    expect(await screen.findByText(/^Nenhum piloto na pista\.$/)).toBeDefined();
  });

  it('erro de leitura nao vira "nenhum piloto"', async () => {
    loadRows.mockResolvedValue({ data: null, error: { message: 'permission denied' } });
    renderSpectator();

    expect(await screen.findByText(/não foi possível carregar a pista/i)).toBeDefined();
  });

  it('identificador que nao e UUID nem consulta a view', async () => {
    renderSpectator('season-1');

    await waitFor(() => expect(screen.getByText(/endereço inválido/i)).toBeDefined());
    expect(loadRows).not.toHaveBeenCalled();
  });
});
