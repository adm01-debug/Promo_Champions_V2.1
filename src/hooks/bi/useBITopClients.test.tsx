import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let topRows: Array<{
  tipo: string;
  rotulo: string;
  empresa: string | null;
  receita: number | string;
  pedidos: number | string;
}> = [];
let compraRows: Array<{
  fornecedor: string;
  receita: number | string;
  produtos: number | string;
  itens: number | string;
}> = [];
let erroTop: { message: string } | null = null;

// A agregacao passou a vir do banco (etapa 166): o mock responde por nome de
// RPC, para o teste falhar se alguem voltar a somar no navegador.
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (nome: string) => {
      if (nome === 'bi_top_clientes_do_periodo') {
        return Promise.resolve({ data: erroTop ? null : topRows, error: erroTop });
      }
      if (nome === 'bi_compras_por_fornecedor') {
        return Promise.resolve({ data: compraRows, error: null });
      }
      return Promise.reject(new Error(`RPC inesperada: ${nome}`));
    },
  },
}));

import { useBITopClients } from './useBITopClients';

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    {
      client: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    },
    children
  );

describe('useBITopClients', () => {
  beforeEach(() => {
    topRows = [];
    compraRows = [];
    erroTop = null;
  });

  it('separa o retorno da RPC em clientes e empresas', async () => {
    topRows = [
      { tipo: 'cliente', rotulo: 'Alfa', empresa: 'Empresa A', receita: 400, pedidos: 2 },
      { tipo: 'cliente', rotulo: 'Beta', empresa: 'Empresa A', receita: 300, pedidos: 1 },
      { tipo: 'empresa', rotulo: 'Empresa A', empresa: null, receita: 700, pedidos: 3 },
    ];

    const { result } = renderHook(() => useBITopClients(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.topClients).toEqual([
      { name: 'Alfa', company: 'Empresa A', totalValue: 400, ordersCount: 2 },
      { name: 'Beta', company: 'Empresa A', totalValue: 300, ordersCount: 1 },
    ]);
    expect(result.current.data?.topCompanies).toEqual([
      { company: 'Empresa A', totalValue: 700, ordersCount: 3 },
    ]);
  });

  it('converte os numeros das compras, que o Postgres devolve como texto', async () => {
    compraRows = [{ fornecedor: 'Forn A', receita: '1500', produtos: '2', itens: '16' }];

    const { result } = renderHook(() => useBITopClients(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.supplierSales).toEqual([
      { supplierName: 'Forn A', totalValue: 1500, productsCount: 2, itemsCount: 16 },
    ]);
  });

  it('propaga erro da RPC em vez de mostrar painel vazio', async () => {
    erroTop = { message: 'permission denied' };

    const { result } = renderHook(() => useBITopClients(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
