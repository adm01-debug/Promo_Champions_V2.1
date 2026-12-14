import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

type Resultado = { data: unknown; error: unknown };

const estado = {
  leads: { data: [], error: null } as Resultado,
  activities: { data: [], error: null } as Resultado,
};

const TABELA_PARA_ESTADO: Record<string, keyof typeof estado> = {
  sales: 'leads',
  activities: 'activities',
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const chain: Record<string, unknown> = {};
      const chave = TABELA_PARA_ESTADO[tabela];
      const resultado = () =>
        Promise.resolve(chave ? estado[chave] : { data: [], error: null });
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.order = () => chain;
      chain.limit = () => chain;
      chain.is = () => chain;
      chain.in = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: null, error: null });
      chain.then = (resolve: (v: Resultado) => void) => resultado().then(resolve);
      return chain;
    },
  },
}));

const { LeadSLAMonitor } = await import('./LeadSLAMonitor');

function renderComQueryClient() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <LeadSLAMonitor />
    </QueryClientProvider>
  );
}

describe('LeadSLAMonitor', () => {
  beforeEach(() => {
    estado.leads = { data: [], error: null };
    estado.activities = { data: [], error: null };
  });

  it('mostra mensagem de falha em vez de SLA 100% quando a leitura de leads falha', async () => {
    estado.leads = { data: null, error: new Error('boom') };
    renderComQueryClient();
    expect(
      await screen.findByText('Não foi possível carregar o SLA de leads')
    ).toBeTruthy();
    expect(screen.queryByText('100%')).toBeNull();
  });

  it('mostra o SLA real quando a consulta responde', async () => {
    estado.leads = {
      data: [{ id: 'l1', created_at: new Date().toISOString(), status: 'pending' }],
      error: null,
    };
    renderComQueryClient();
    expect(await screen.findByText('Monitor de SLA de Leads')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar o SLA de leads')).toBeNull();
  });
});
