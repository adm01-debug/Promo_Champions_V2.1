import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Estado da consulta do feed, trocado caso a caso.
const estadoDaConsulta: {
  data: unknown[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  fetchStatus: 'fetching' | 'paused' | 'idle';
} = {
  data: [],
  isLoading: false,
  isError: false,
  error: null,
  fetchStatus: 'idle',
};

const refetch = vi.fn();

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ ...estadoDaConsulta, refetch }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: () => ({
      on: function () {
        return this;
      },
      subscribe: function () {
        return this;
      },
    }),
    removeChannel: vi.fn(),
  },
}));

vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

const renderizar = async () => {
  const { default: TeamActivityFeed } = await import('./TeamActivityFeed');
  return render(
    <MemoryRouter>
      <TeamActivityFeed />
    </MemoryRouter>
  );
};

const ERRO =
  'Não foi possível carregar o feed da equipe. Isso não quer dizer que ninguém registrou atividade.';

describe('TeamActivityFeed', () => {
  beforeEach(() => {
    estadoDaConsulta.data = [];
    estadoDaConsulta.isLoading = false;
    estadoDaConsulta.isError = false;
    estadoDaConsulta.error = null;
    estadoDaConsulta.fetchStatus = 'idle';
    refetch.mockClear();
  });

  it('falha de leitura nao aparece como feed vazio', async () => {
    estadoDaConsulta.isError = true;
    estadoDaConsulta.error = new Error('permission denied for table activities');
    estadoDaConsulta.data = undefined;

    await renderizar();

    expect(screen.getByText(ERRO)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
    // Se este texto aparecer, o gestor conclui que a equipe nao trabalhou hoje.
    expect(screen.queryByText('Nenhuma atividade registrada')).toBeNull();
  });

  it('offline com retry pausado tambem nao vira feed vazio', async () => {
    // networkMode 'offlineFirst': isError continua false e data fica undefined.
    estadoDaConsulta.fetchStatus = 'paused';
    estadoDaConsulta.data = undefined;

    await renderizar();

    expect(screen.getByText(ERRO)).toBeTruthy();
    expect(screen.queryByText('Nenhuma atividade registrada')).toBeNull();
  });

  it('feed realmente vazio continua mostrando "Nenhuma atividade registrada"', async () => {
    await renderizar();

    expect(screen.getByText('Nenhuma atividade registrada')).toBeTruthy();
    expect(screen.queryByText(ERRO)).toBeNull();
  });

  it('carregando mostra o esqueleto, nem erro nem vazio', async () => {
    estadoDaConsulta.isLoading = true;
    estadoDaConsulta.data = undefined;

    await renderizar();

    expect(screen.queryByText('Nenhuma atividade registrada')).toBeNull();
    expect(screen.queryByText(ERRO)).toBeNull();
  });
});
