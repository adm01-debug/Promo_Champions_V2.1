import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  sucesso: vi.fn(),
  erro: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

vi.mock('sonner', () => ({
  toast: { success: mocks.sucesso, error: mocks.erro },
}));

function envoltorio() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('textoValido', () => {
  it('exige de 2 a 200 caracteres sem contar espaços nas pontas', async () => {
    const { textoValido } = await import('./useUpdateOwnSale');
    expect(textoValido('')).toBe(false);
    expect(textoValido(' a ')).toBe(false);
    expect(textoValido('Ab')).toBe(true);
    expect(textoValido('x'.repeat(200))).toBe(true);
    expect(textoValido('x'.repeat(201))).toBe(false);
  });
});

describe('mensagemDeErro', () => {
  it('traduz as exceções da RPC', async () => {
    const { mensagemDeErro } = await import('./useUpdateOwnSale');
    expect(mensagemDeErro({ message: 'Not authenticated as a salesperson' })).toContain(
      'vinculado a um vendedor'
    );
    expect(mensagemDeErro({ message: 'Sale not found or not owned by you' })).toContain(
      'não está na sua carteira'
    );
    expect(mensagemDeErro({ message: 'permission denied for function' })).toContain(
      'não tem permissão'
    );
    expect(mensagemDeErro({ message: 'timeout' })).toBe('timeout');
    expect(mensagemDeErro(null)).toBe('Não foi possível salvar a correção.');
  });
});

describe('useUpdateOwnSale', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.sucesso.mockReset();
    mocks.erro.mockReset();
  });

  it('envia os campos aparados e avisa o sucesso', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const { useUpdateOwnSale } = await import('./useUpdateOwnSale');
    const { result } = renderHook(() => useUpdateOwnSale(), { wrapper: envoltorio() });

    act(() =>
      result.current.mutate({
        saleId: 'venda-1',
        clientName: '  Acme  ',
        productName: ' Caneta ',
      })
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('update_own_sale', {
      p_sale_id: 'venda-1',
      p_client_name: 'Acme',
      p_product_name: 'Caneta',
    });
    expect(mocks.sucesso).toHaveBeenCalledWith('Negócio corrigido');
  });

  it('omite campo vazio para a RPC manter o valor atual', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const { useUpdateOwnSale } = await import('./useUpdateOwnSale');
    const { result } = renderHook(() => useUpdateOwnSale(), { wrapper: envoltorio() });

    act(() => result.current.mutate({ saleId: 'venda-2', clientName: '   ' }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('update_own_sale', {
      p_sale_id: 'venda-2',
      p_client_name: undefined,
      p_product_name: undefined,
    });
  });

  it('mostra a mensagem traduzida quando a RPC recusa', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: 'Sale not found or not owned by you' },
    });
    const { useUpdateOwnSale } = await import('./useUpdateOwnSale');
    const { result } = renderHook(() => useUpdateOwnSale(), { wrapper: envoltorio() });

    act(() => result.current.mutate({ saleId: 'venda-3', clientName: 'Acme' }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mocks.erro).toHaveBeenCalledWith(
      expect.stringContaining('não está na sua carteira')
    );
    expect(mocks.sucesso).not.toHaveBeenCalled();
  });
});
