import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EnhancedTVMode } from './EnhancedTVMode';

const estado = { falharSalespeople: false };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: () =>
      estado.falharSalespeople
        ? Promise.resolve({ data: null, error: { message: 'rls' } })
        : Promise.resolve({ data: [], error: null }),
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.order = () => chain;
      chain.limit = () => Promise.resolve({ data: [], error: null });
      chain.then = (fn: (v: unknown) => unknown) =>
        Promise.resolve({ data: [], error: null }).then(fn);
      return chain;
    },
  },
}));

const renderizar = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <EnhancedTVMode />
    </QueryClientProvider>
  );
};

describe('EnhancedTVMode', () => {
  beforeEach(() => {
    estado.falharSalespeople = false;
  });

  it('falha ao carregar o ranking avisa, em vez de mostrar tela vazia', async () => {
    estado.falharSalespeople = true;
    renderizar();
    expect(
      await screen.findByText('Não foi possível carregar os dados desta tela')
    ).toBeInTheDocument();
  });

  it('sem erro mostra a tela de ranking normalmente', async () => {
    renderizar();
    expect((await screen.findAllByText('RANKING AO VIVO')).length).toBeGreaterThan(0);
    expect(
      screen.queryByText('Não foi possível carregar os dados desta tela')
    ).not.toBeInTheDocument();
  });
});
