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

describe('valorEmReais', () => {
  it('lê valor pt-BR e recusa o que não é valor', async () => {
    const { valorEmReais } = await import('./useUpdateOwnSale');
    // Milhar com ponto não pode virar centavo: era o erro que faria o vendedor
    // gravar R$ 12,50 no lugar de R$ 12.500.
    expect(valorEmReais('12.500')).toBe(12500);
    expect(valorEmReais('12.500,50')).toBe(12500.5);
    expect(valorEmReais('R$ 1.234.567,89')).toBe(1234567.89);
    expect(valorEmReais('2000')).toBe(2000);
    expect(valorEmReais('12500.5')).toBe(12500.5);
    expect(valorEmReais('1500,00')).toBe(1500);

    expect(valorEmReais('')).toBeNull();
    expect(valorEmReais('abc')).toBeNull();
    expect(valorEmReais('0')).toBeNull();
    expect(valorEmReais('-50')).toBeNull();
    expect(valorEmReais('1,2,3')).toBeNull();
  });
});

describe('mensagemDeErro', () => {
  it('traduz as exceções da RPC', async () => {
    const { mensagemDeErro } = await import('./useUpdateOwnSale');
    expect(
      mensagemDeErro({
        message: 'valor_abaixo_da_alcada: queda de 40.00 por cento supera a alcada',
      })
    ).toContain('passa da sua alçada');
    expect(
      mensagemDeErro({ message: 'valor_invalido: o valor do negocio tem de ser maior' })
    ).toContain('maior que zero');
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

  it('manda o valor do negócio em p_amount', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const { useUpdateOwnSale } = await import('./useUpdateOwnSale');
    const { result } = renderHook(() => useUpdateOwnSale(), { wrapper: envoltorio() });

    act(() => result.current.mutate({ saleId: 'venda-4', amount: 2500.5 }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('update_own_sale', {
      p_sale_id: 'venda-4',
      p_client_name: undefined,
      p_product_name: undefined,
      p_amount: 2500.5,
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
