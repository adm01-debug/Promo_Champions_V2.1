import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it, vi } from 'vitest';

const removeChannel = vi.fn();
let loadResultado: { data: unknown; error: unknown } = { data: [], error: null };
const loadRows = vi.fn(() => Promise.resolve(loadResultado));

vi.mock('@/integrations/supabase/client', () => {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
  };
  return {
    supabase: {
      channel: () => channel,
      removeChannel: (...args: unknown[]) => removeChannel(...args),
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

import { screen, waitFor } from '@testing-library/react';
import RaceSpectator from './RaceSpectator';

function renderSpectator() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/corrida/espectador/season-1']}>
        <Routes>
          <Route path="/corrida/espectador/:seasonId" element={<RaceSpectator />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('RaceSpectator — canais de tempo real liberados (etapa 138)', () => {
  it('remove o canal ao desmontar a tela', () => {
    loadResultado = { data: [], error: null };
    removeChannel.mockClear();
    const { unmount } = renderSpectator();

    expect(removeChannel).not.toHaveBeenCalled();
    unmount();
    expect(removeChannel).toHaveBeenCalledTimes(1);
  });
});

describe('RaceSpectator — falha de leitura', () => {
  it('avisa que a leitura falhou em vez de dizer que a pista está vazia', async () => {
    loadResultado = { data: null, error: new Error('boom') };
    renderSpectator();

    await waitFor(() =>
      expect(
        screen.getByText(
          'A leitura falhou agora. A pista não está vazia — ela não foi lida.'
        )
      ).toBeTruthy()
    );
    expect(screen.queryByText('Nenhum piloto na pista.')).toBeNull();
  });
});
