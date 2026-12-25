import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';
import type { ReactNode } from 'react';

type Linha = { cliente: string; vendedor_id: string; compras: number; valor: number };
type Args = { p_desde?: string; p_ate?: string };

const mockRpc = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (nome: string, args: Args) => mockRpc(nome, args),
    from: () => ({ select: () => Promise.resolve({ data: [], error: null }) }),
  },
}));

const { useSalesInsights } = await import('./useSalesInsights');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

const linha = (cliente: string, compras: number): Linha => ({
  cliente,
  vendedor_id: 'v1',
  compras,
  valor: compras * 100,
});

/** Imita o builder do PostgREST: `.order().order().range()` devolve a fatia. */
const resposta = (linhas: Linha[]) => {
  const builder = {
    order: () => builder,
    range: (de: number, ate: number) =>
      Promise.resolve({ data: linhas.slice(de, ate + 1), error: null }),
  };
  return builder;
};

const fimDoMesPassado = endOfMonth(subMonths(new Date(), 1)).toISOString();
const inicioDoMes = startOfMonth(new Date()).toISOString();

describe('useSalesInsights — taxa de recompra', () => {
  beforeEach(() => {
    mockRpc.mockReset();
  });

  it('compara o acumulado de hoje com o acumulado no fechamento do mês anterior', async () => {
    const historico = [linha('A', 3), linha('B', 2), linha('C', 1), linha('D', 1)];
    const ateMesPassado = [linha('A', 2), linha('B', 1), linha('C', 1), linha('D', 1)];
    mockRpc.mockImplementation((_nome: string, args: Args) => {
      if (!args.p_desde && !args.p_ate) return resposta(historico);
      if (!args.p_desde && args.p_ate === fimDoMesPassado) return resposta(ateMesPassado);
      return resposta(args.p_desde === inicioDoMes ? [linha('A', 1)] : []);
    });

    const { result } = renderHook(() => useSalesInsights(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.repurchaseRateGlobal).toBe(50);
    expect(result.current.data?.repurchaseRatePrevMonth).toBe(25);
    expect(result.current.data?.repurchaseRateChange).toBe(100);
  });

  it('lê além do teto de 1000 linhas do PostgREST', async () => {
    const historico = Array.from({ length: 1500 }, (_, i) =>
      linha(`c${i}`, i < 1200 ? 1 : 2)
    );
    mockRpc.mockImplementation((_nome: string, args: Args) =>
      resposta(!args.p_desde && !args.p_ate ? historico : [])
    );

    const { result } = renderHook(() => useSalesInsights(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.totalUniqueClients).toBe(1500);
    expect(result.current.data?.totalRepurchaseClients).toBe(300);
  });
});
