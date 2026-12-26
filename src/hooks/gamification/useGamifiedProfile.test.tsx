import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';

type Resp = { data: unknown; error: { message: string } | null };

const respostas: Record<string, Resp> = {};

vi.mock('@/integrations/supabase/client', () => {
  const makeBuilder = (table: string) => {
    const resp = () => respostas[table] ?? { data: [], error: null };
    const b = {
      select: () => b,
      eq: () => b,
      in: () => b,
      or: () => b,
      gte: () => b,
      lte: () => b,
      single: () => Promise.resolve(resp()),
      maybeSingle: () => Promise.resolve(resp()),
      then: (resolve: (v: Resp) => unknown) => Promise.resolve(resp()).then(resolve),
    };
    return b;
  };
  return { supabase: { from: (table: string) => makeBuilder(table) } };
});

const { useGamifiedProfile } = await import('./useGamifiedProfile');

function renderizar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  return renderHook(() => useGamifiedProfile('sp-1'), { wrapper });
}

describe('useGamifiedProfile', () => {
  beforeEach(() => {
    for (const k of Object.keys(respostas)) delete respostas[k];
    respostas.salespeople = {
      data: { id: 'sp-1', name: 'Ana', avatar_url: null, role: 'closer' },
      error: null,
    };
    respostas.sales_streaks = { data: null, error: null };
    respostas.league_members = { data: null, error: null };
  });

  it('lê liga e pontos de league_members/leagues, não de salesperson_leagues', async () => {
    respostas.league_members = {
      data: { weekly_xp: 320, leagues: { name: 'Ouro', tier: 3 } },
      error: null,
    };
    respostas.salesperson_leagues = {
      data: { league: 'bronze', points: 0 },
      error: null,
    };

    const { result } = renderizar();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({
      league: 'Ouro',
      leagueTier: 3,
      leaguePoints: 320,
    });
  });

  it('vendedor sem inscrição fica sem liga, em vez de Bronze inventado', async () => {
    const { result } = renderizar();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({
      league: null,
      leagueTier: null,
      leaguePoints: 0,
    });
  });

  it('falha de leitura da liga vira erro, não perfil zerado', async () => {
    respostas.league_members = { data: null, error: { message: 'permission denied' } };

    const { result } = renderizar();

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
