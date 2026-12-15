import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SeasonsManagerTable } from './SeasonsManagerTable';

// Etapa 113: a rota /race-arena/spectator/:seasonId era orfa — existia a
// pagina, existia a view publica, mas nenhum lugar do app gerava o link. O
// botao "modo espectador" na tabela de temporadas e o unico caminho ate ela.

const temp = {
  id: 'season-42',
  name: 'Temporada Q4',
  role_type: 'closer',
  status: 'active',
  start_date: '2026-10-01T00:00:00Z',
  end_date: '2026-12-31T00:00:00Z',
  goal_amount: 100000,
  winner_id: null,
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ order: () => Promise.resolve({ data: [temp], error: null }) }),
      update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
      delete: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
    }),
    channel: () => {
      const ch = { on: () => ch, subscribe: () => ch };
      return ch;
    },
    removeChannel: () => Promise.resolve(),
  },
}));

vi.mock('@/lib/supabase/realtime', () => ({
  uniqueChannelTopic: (t: string) => t,
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock('../StartSeasonDialog', () => ({ StartSeasonDialog: () => null }));

function renderTable() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <SeasonsManagerTable />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SeasonsManagerTable — modo espectador (etapa 113)', () => {
  it('oferece o link do espectador publico com o id da temporada', async () => {
    renderTable();
    const link = await screen.findByTitle('Abrir modo espectador (TV do escritório)');
    expect(link.getAttribute('href')).toBe('/race-arena/spectator/season-42');
    expect(link.getAttribute('target')).toBe('_blank');
  });
});
