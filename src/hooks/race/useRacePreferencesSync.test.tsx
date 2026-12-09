import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  linha: null as unknown,
  erro: null as { message: string } | null,
  upsert: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: db.linha, error: db.erro }),
        }),
      }),
      upsert: (...a: unknown[]) => {
        db.upsert(...a);
        return Promise.resolve({ error: null });
      },
    }),
  },
}));

import { useRacePreferencesSync } from './useRacePreferencesSync';
import { CHAVES_LOCAIS, emitirPreferenciaDaArena } from './racePreferences';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('useRacePreferencesSync', () => {
  beforeEach(() => {
    window.localStorage.clear();
    db.linha = null;
    db.erro = null;
    db.upsert.mockReset();
  });

  it('aplica a linha do banco no cache local', async () => {
    db.linha = {
      view_mode: 'analysis',
      calm_mode: true,
      audio_muted: true,
      tour_completed: true,
    };
    renderHook(() => useRacePreferencesSync(), { wrapper });
    await waitFor(() =>
      expect(window.localStorage.getItem(CHAVES_LOCAIS.view_mode)).toBe('analysis')
    );
    expect(window.localStorage.getItem(CHAVES_LOCAIS.calm_mode)).toBe('1');
    expect(window.localStorage.getItem(CHAVES_LOCAIS.tour_completed)).toBe('1');
  });

  it('sem linha no banco não escreve nada até o usuário mudar algo', async () => {
    const { result } = renderHook(() => useRacePreferencesSync(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it('grava no banco quando a arena emite uma mudança', async () => {
    const { result } = renderHook(() => useRacePreferencesSync(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    window.localStorage.setItem(CHAVES_LOCAIS.calm_mode, '1');
    act(() => emitirPreferenciaDaArena({ calm_mode: true }));
    await waitFor(() => expect(db.upsert).toHaveBeenCalled());
    expect(db.upsert.mock.calls[0]![0]).toMatchObject({ user_id: 'u1', calm_mode: true });
    expect(db.upsert.mock.calls[0]![1]).toEqual({ onConflict: 'user_id' });
  });

  it('erro de leitura marca isError e mantém o cache local', async () => {
    db.erro = { message: 'boom' };
    window.localStorage.setItem(CHAVES_LOCAIS.view_mode, 'immersive');
    const { result } = renderHook(() => useRacePreferencesSync(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(window.localStorage.getItem(CHAVES_LOCAIS.view_mode)).toBe('immersive');
  });
});
