import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InsightsImpactPanel } from './InsightsImpactPanel';

const respostas: Record<string, { data: unknown; error: unknown }> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const query: Record<string, unknown> = {
        select: () => query,
        order: () => query,
        limit: () => query,
        gte: () => query,
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve(respostas[tabela]).then(resolve),
      };
      return query;
    },
  },
}));

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

const INSIGHT = { id: 'i1', title: 'Ligar antes', applied_at: '2026-12-10T00:00:00Z' };

describe('InsightsImpactPanel', () => {
  beforeEach(() => {
    respostas.win_loss_insights = { data: [INSIGHT], error: null };
    respostas.win_loss_analyses = { data: [], error: null };
  });

  it.each(['win_loss_insights', 'win_loss_analyses'])(
    'falha ao ler %s mostra erro e deixa tentar de novo',
    async tabela => {
      respostas[tabela] = { data: null, error: { message: 'permission denied' } };
      render(<InsightsImpactPanel />, { wrapper });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível carregar o impacto dos insights.'
      );
      expect(
        screen.queryByText(/Marque insights como aplicados/)
      ).not.toBeInTheDocument();

      respostas.win_loss_insights = { data: [], error: null };
      respostas.win_loss_analyses = { data: [], error: null };
      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

      expect(
        await screen.findByText(/Marque insights como aplicados/)
      ).toBeInTheDocument();
    }
  );
});
