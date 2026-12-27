import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const hoje = new Date().toISOString().slice(0, 10);
const linhas = [
  {
    id: 'agendada',
    salesperson_id: 'v2',
    percentual: 20,
    vigencia_inicio: '2999-01-01',
    vigencia_fim: null,
    motivo: null,
    criado_por: null,
    criado_em: '2026-01-01T00:00:00Z',
  },
  {
    id: 'temporaria-geral',
    salesperson_id: null,
    percentual: 15,
    vigencia_inicio: '2026-03-01',
    vigencia_fim: '2999-12-31',
    motivo: 'campanha',
    criado_por: null,
    criado_em: '2026-03-01T00:00:00Z',
  },
];

const filtro = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        or: (expr: string) => {
          filtro(expr);
          return { order: () => Promise.resolve({ data: linhas, error: null }) };
        },
      }),
    }),
    rpc: () => Promise.resolve({ data: [], error: null }),
  },
}));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ canApproveCommercialDiscount: true }),
}));
vi.mock('@/hooks/sales/useSalespeople', () => ({
  useSalespeople: () => ({ data: [{ id: 'v2', name: 'Vendedora Dois' }] }),
}));

const { useAlcadasVigentes } = await import('@/hooks/comercial/useAlcadaDesconto');
const { default: AlcadaDesconto } = await import('./AlcadaDesconto');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('Alçada de desconto — em vigor', () => {
  it('busca também a alçada com data fim ainda não vencida', async () => {
    const { result } = renderHook(() => useAlcadasVigentes(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(filtro).toHaveBeenCalledWith(`vigencia_fim.is.null,vigencia_fim.gte.${hoje}`);
    expect(result.current.data?.map(l => l.vigente)).toEqual([false, true]);
  });

  it('mostra a temporária, usa seu percentual e não oferece encerrar o que o banco recusa', async () => {
    render(<AlcadaDesconto />, { wrapper });

    const temporaria = (await screen.findByText(/desde 01\/03\/2026 ate 31\/12\/2999/))
      .parentElement?.parentElement as HTMLElement;
    expect(within(temporaria).getByText('Padrao geral')).toBeInTheDocument();
    expect(screen.getByText(/Padrao da empresa 15/)).toBeInTheDocument();
    expect(screen.getByText('agendada')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Encerrar hoje' })
    ).not.toBeInTheDocument();
  });
});
