import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  linhas: [] as Array<{ status: string }>,
  erro: null as { message: string } | null,
  filtros: [] as Array<{ coluna: string; valor: string }>,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        gte: (coluna: string, valor: string) => {
          db.filtros.push({ coluna, valor });
          return Promise.resolve({ data: db.linhas, error: db.erro });
        },
        then: (resolve: (v: { data: unknown; error: unknown }) => unknown) =>
          resolve({ data: db.linhas, error: db.erro }),
      }),
    }),
  },
}));

import { useProspectingFunnel as doMetrics } from '@/hooks/useSDRMetrics';
import { useProspectingFunnel } from './useProspectingFunnel';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

/**
 * Etapa 134 (A-98): so pode existir uma implementacao do funil de prospeccao.
 */
describe('useProspectingFunnel (etapa 134)', () => {
  beforeEach(() => {
    db.linhas = [];
    db.erro = null;
    db.filtros = [];
  });

  it('reexporta a mesma implementacao de useSDRMetrics (sem duplicata)', () => {
    expect(useProspectingFunnel).toBe(doMetrics);
  });

  it('aplica o recorte de 90 dias e conta as etapas do funil', async () => {
    db.linhas = [
      { status: 'lead' },
      { status: 'lead' },
      { status: 'proposal' },
      { status: 'completed' },
      { status: 'lost' },
    ];

    const { result } = renderHook(() => useProspectingFunnel(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(db.filtros).toHaveLength(1);
    expect(db.filtros[0].coluna).toBe('created_at');
    const janelaDias = Math.round(
      (Date.now() - new Date(db.filtros[0].valor).getTime()) / 86_400_000
    );
    expect(janelaDias).toBeGreaterThanOrEqual(89);
    expect(janelaDias).toBeLessThanOrEqual(91);

    const funil = result.current.data ?? [];
    expect(funil.map(f => f.stage)).toEqual([
      'Leads',
      'Qualificados',
      'Proposta',
      'Negociação',
      'Fechados',
    ]);
    expect(funil.find(f => f.stage === 'Leads')?.count).toBe(2);
    expect(funil.find(f => f.stage === 'Fechados')?.count).toBe(1);
    expect(funil.find(f => f.stage === 'Negociação')?.count).toBe(0);
  });
});
